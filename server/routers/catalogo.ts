/**
 * Búsqueda del mecánico sobre el inventario REAL de las refaccionarias (archivo o ERP).
 * Regresa todo lo que hay en el radio; el mapa, el orden y los filtros se aplican en la app para que sean instantáneos.
 */
import { and, eq, gt, like } from "drizzle-orm";
import { z } from "zod";
import { inventario, refaccionarias } from "../../drizzle/schema";
import { distanciaKm } from "../../shared/geo";
import { envioEstimado, minutosEstimados } from "../../shared/envio-estimado";
import type { Resultado } from "../../shared/ranking";
import { terminosBusqueda } from "../../shared/texto";
import { getDb } from "../db";
import { domirider } from "../domirider";
import { ENV } from "../env";
import { tallerDe } from "../servicios";
import { mecanico, router } from "../trpc";

export const catalogoRouter = router({
  buscar: mecanico
    .input(z.object({ q: z.string().trim().min(2).max(120) }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const taller = await tallerDe(db, ctx.sesion.usuarioId);
      const terminos = terminosBusqueda(input.q);
      const tabulador = await domirider().tabulador();

      const filas = terminos.length
        ? await db
          .select({ art: inventario, tienda: refaccionarias })
          .from(inventario)
          .innerJoin(refaccionarias, eq(refaccionarias.id, inventario.refaccionariaId))
          .where(and(
            eq(refaccionarias.activa, true),
            gt(inventario.existencia, 0),
            ...terminos.map((t) => like(inventario.textoBusqueda, `%${t.replace(/[%_\\]/g, "")}%`)),
          ))
          .limit(1000)
        : [];

      const resultados: Resultado[] = [];
      for (const { art, tienda } of filas) {
        const lat = Number(tienda.latitud);
        const lng = Number(tienda.longitud);
        const km = distanciaKm({ lat: taller.lat, lng: taller.lng }, { lat, lng });
        if (km > ENV.radioSolicitudKm) continue;
        resultados.push({
          id: `inv-${art.id}`,
          refaccionariaId: tienda.id,
          tienda: tienda.nombre,
          lat,
          lng,
          descripcion: art.descripcion,
          marca: art.marca,
          numeroParte: art.numeroParte,
          precio: Number(art.precio),
          existencia: art.existencia,
          distanciaKm: Math.round(km * 10) / 10,
          envio: envioEstimado(tabulador, km),
          minutos: minutosEstimados(km),
          corteInventario: tienda.ultimoCorteInventario ?? art.actualizadoAt,
          fotoUrl: art.fotoUrl,
        });
      }

      // Tiendas en el radio sin la pieza cargada: a ellas se les puede pedir cotización.
      const tiendas = await db.select({ id: refaccionarias.id, lat: refaccionarias.latitud, lng: refaccionarias.longitud })
        .from(refaccionarias).where(eq(refaccionarias.activa, true));
      const cercanas = tiendas.filter((t) => distanciaKm({ lat: taller.lat, lng: taller.lng }, { lat: Number(t.lat), lng: Number(t.lng) }) <= ENV.radioSolicitudKm);
      const conPieza = new Set(resultados.map((r) => r.refaccionariaId));

      return {
        taller: { lat: taller.lat, lng: taller.lng, direccion: taller.direccion },
        resultados: resultados.slice(0, 300),
        tiendasCercanas: cercanas.length,
        tiendasSinDato: cercanas.filter((t) => !conPieza.has(t.id)).length,
        radioKm: ENV.radioSolicitudKm,
      };
    }),
});
