/** Solicitudes de cotización: el mecánico describe la pieza y las refaccionarias cercanas responden. */
import { TRPCError } from "@trpc/server";
import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { cotizaciones, refaccionarias, solicitudes } from "../../drizzle/schema";
import { envioEstimado, minutosEstimados } from "../../shared/envio-estimado";
import { distanciaKm } from "../../shared/geo";
import type { Resultado } from "../../shared/ranking";
import { getDb, type Db } from "../db";
import { domirider } from "../domirider";
import { ENV } from "../env";
import { tallerDe } from "../servicios";
import { mecanico, router } from "../trpc";

const anioActual = new Date().getFullYear();

export async function expirarSolicitudes(db: Db) {
  await db.update(solicitudes).set({ estado: "expirada" })
    .where(and(eq(solicitudes.estado, "abierta"), lt(solicitudes.expiraAt, new Date())));
}

async function solicitudPropia(db: Db, id: number, mecanicoId: number) {
  const [s] = await db.select().from(solicitudes).where(and(eq(solicitudes.id, id), eq(solicitudes.mecanicoId, mecanicoId))).limit(1);
  if (!s) throw new TRPCError({ code: "NOT_FOUND", message: "No encontramos esa solicitud." });
  return s;
}

export const solicitudesRouter = router({
  crear: mecanico
    .input(z.object({
      vehiculoMarca: z.string().trim().min(2).max(60),
      vehiculoModelo: z.string().trim().min(1).max(60),
      vehiculoAnio: z.number().int().min(1950).max(anioActual + 1),
      vehiculoMotor: z.string().trim().max(60).optional(),
      pieza: z.string().trim().min(3, "Describe la pieza.").max(200),
      numeroParte: z.string().trim().max(80).optional(),
      cantidad: z.number().int().min(1).max(50).default(1),
      notas: z.string().trim().max(1000).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const taller = await tallerDe(db, ctx.sesion.usuarioId);
      const [r] = await db.insert(solicitudes).values({
        mecanicoId: ctx.sesion.usuarioId,
        vehiculoMarca: input.vehiculoMarca,
        vehiculoModelo: input.vehiculoModelo,
        vehiculoAnio: input.vehiculoAnio,
        vehiculoMotor: input.vehiculoMotor || null,
        pieza: input.pieza,
        numeroParte: input.numeroParte || null,
        cantidad: input.cantidad,
        notas: input.notas || null,
        direccion: taller.direccion,
        latitud: String(taller.lat),
        longitud: String(taller.lng),
        expiraAt: new Date(Date.now() + ENV.minutosSolicitud * 60_000),
      });
      return { id: r.insertId };
    }),

  mias: mecanico.query(async ({ ctx }) => {
    const db = getDb();
    await expirarSolicitudes(db);
    const filas = await db.select({
      s: solicitudes,
      cotizaciones: sql<number>`(select count(*) from ${cotizaciones} where ${cotizaciones.solicitudId} = ${solicitudes.id})`,
    }).from(solicitudes).where(eq(solicitudes.mecanicoId, ctx.sesion.usuarioId)).orderBy(desc(solicitudes.createdAt)).limit(50);
    return filas.map((f) => ({ ...f.s, cotizaciones: Number(f.cotizaciones) }));
  }),

  /** Detalle con las cotizaciones en el mismo formato que la búsqueda (para el mapa y la lista). */
  detalle: mecanico
    .input(z.object({ id: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      await expirarSolicitudes(db);
      const s = await solicitudPropia(db, input.id, ctx.sesion.usuarioId);
      const filas = await db.select({ c: cotizaciones, t: refaccionarias }).from(cotizaciones)
        .innerJoin(refaccionarias, eq(refaccionarias.id, cotizaciones.refaccionariaId))
        .where(eq(cotizaciones.solicitudId, s.id));
      const tabulador = await domirider().tabulador();
      const destino = { lat: Number(s.latitud), lng: Number(s.longitud) };
      const resultados: (Resultado & { cotizacionId: number; estado: string; notas: string | null })[] = filas.map(({ c, t }) => {
        const lat = Number(t.latitud);
        const lng = Number(t.longitud);
        const km = distanciaKm(destino, { lat, lng });
        return {
          id: `cot-${c.id}`,
          cotizacionId: c.id,
          estado: c.estado,
          notas: c.notas,
          refaccionariaId: t.id,
          tienda: t.nombre,
          lat,
          lng,
          descripcion: s.pieza,
          marca: c.marcaPieza,
          numeroParte: c.numeroParte,
          precio: Number(c.precioUnitario) * s.cantidad,
          existencia: null,
          distanciaKm: Math.round(km * 10) / 10,
          envio: envioEstimado(tabulador, km),
          minutos: minutosEstimados(km, c.minutosPreparacion),
          corteInventario: c.createdAt, // la cotización es dato fresco
        };
      });
      return { solicitud: s, taller: destino, resultados };
    }),

  cancelar: mecanico
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const s = await solicitudPropia(db, input.id, ctx.sesion.usuarioId);
      if (s.estado !== "abierta") throw new TRPCError({ code: "BAD_REQUEST", message: "La solicitud ya no está abierta." });
      await db.update(solicitudes).set({ estado: "cancelada" }).where(eq(solicitudes.id, s.id));
      await db.update(cotizaciones).set({ estado: "descartada" }).where(and(eq(cotizaciones.solicitudId, s.id), inArray(cotizaciones.estado, ["enviada"])));
      return { ok: true };
    }),
});
