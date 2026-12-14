/** Pedidos del mecánico: comprar del inventario real o aceptar una cotización, con envío DomiRider o para recoger. */
import { TRPCError } from "@trpc/server";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { cotizaciones, inventario, pedidos, refaccionarias, solicitudes, TIPOS_ENTREGA } from "../../drizzle/schema";
import { totalesPedido } from "../../shared/dinero";
import { envioEstimado } from "../../shared/envio-estimado";
import { distanciaKm } from "../../shared/geo";
import { getDb, type Db } from "../db";
import { domirider } from "../domirider";
import { insertarPedido, sincronizarPedido, tallerDe, tiendaActiva } from "../servicios";
import { mecanico, router } from "../trpc";

const entrega = z.enum(TIPOS_ENTREGA);

/** Envío para un pedido nuevo: cotización real de DomiRider si está configurado; si no, el estimado. */
async function envioPara(tienda: { latitud: string; longitud: string }, destino: { lat: number; lng: number }) {
  const origen = { lat: Number(tienda.latitud), lng: Number(tienda.longitud) };
  const dr = domirider();
  if (dr.configurado()) {
    try {
      return (await dr.cotizar(origen, destino)).envio;
    } catch (e) {
      console.warn("[Birlo] cotización DomiRider falló; uso estimado", e);
    }
  }
  return envioEstimado(await dr.tabulador(), distanciaKm(origen, destino));
}

async function pedidoPropio(db: Db, id: number, mecanicoId: number) {
  const [p] = await db.select().from(pedidos).where(and(eq(pedidos.id, id), eq(pedidos.mecanicoId, mecanicoId))).limit(1);
  if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "No encontramos ese pedido." });
  return p;
}

export const pedidosRouter = router({
  /** Comprar directo del inventario real de una tienda. La tienda confirma existencia antes de mandar repartidor. */
  comprarInventario: mecanico
    .input(z.object({ inventarioId: z.number().int(), cantidad: z.number().int().min(1).max(50), entrega }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const taller = await tallerDe(db, ctx.sesion.usuarioId);
      const [art] = await db.select().from(inventario).where(eq(inventario.id, input.inventarioId)).limit(1);
      if (!art || art.existencia < input.cantidad) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Ya no hay suficientes piezas en esa tienda. Busca de nuevo." });
      }
      const tienda = await tiendaActiva(db, art.refaccionariaId);
      const envio = input.entrega === "envio" ? await envioPara(tienda, taller) : 0;
      const t = totalesPedido(Number(art.precio), input.cantidad, envio);
      return insertarPedido(db, {
        origen: "inventario",
        inventarioId: art.id,
        mecanicoId: ctx.sesion.usuarioId,
        refaccionariaId: tienda.id,
        descripcion: [art.descripcion, art.marca].filter(Boolean).join(" · ").slice(0, 255),
        cantidad: input.cantidad,
        precioUnitario: Number(art.precio).toFixed(2),
        subtotal: t.subtotal.toFixed(2),
        envio: t.envio.toFixed(2),
        total: t.total.toFixed(2),
        tipoEntrega: input.entrega,
        destinoDireccion: taller.direccion,
        destinoLatitud: String(taller.lat),
        destinoLongitud: String(taller.lng),
      });
    }),

  /** Aceptar una cotización: cierra la solicitud y descarta las demás. */
  aceptarCotizacion: mecanico
    .input(z.object({ cotizacionId: z.number().int(), entrega }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [c] = await db.select().from(cotizaciones).where(eq(cotizaciones.id, input.cotizacionId)).limit(1);
      if (!c) throw new TRPCError({ code: "NOT_FOUND", message: "No encontramos esa cotización." });
      const [s] = await db.select().from(solicitudes).where(and(eq(solicitudes.id, c.solicitudId), eq(solicitudes.mecanicoId, ctx.sesion.usuarioId))).limit(1);
      if (!s) throw new TRPCError({ code: "NOT_FOUND", message: "No encontramos esa solicitud." });
      const tienda = await tiendaActiva(db, c.refaccionariaId);
      const destino = { lat: Number(s.latitud), lng: Number(s.longitud) };
      const envio = input.entrega === "envio" ? await envioPara(tienda, destino) : 0;

      // Sólo una cotización gana: el update condicional evita dobles pedidos con dos toques.
      const [r] = await db.update(solicitudes).set({ estado: "elegida" }).where(and(eq(solicitudes.id, s.id), inArray(solicitudes.estado, ["abierta", "expirada"])));
      if (r.affectedRows === 0) throw new TRPCError({ code: "CONFLICT", message: "Esta solicitud ya tiene pedido o fue cancelada." });
      await db.update(cotizaciones).set({ estado: "aceptada" }).where(eq(cotizaciones.id, c.id));
      await db.update(cotizaciones).set({ estado: "descartada" }).where(and(eq(cotizaciones.solicitudId, s.id), ne(cotizaciones.id, c.id)));

      const t = totalesPedido(Number(c.precioUnitario), s.cantidad, envio);
      return insertarPedido(db, {
        origen: "cotizacion",
        solicitudId: s.id,
        cotizacionId: c.id,
        mecanicoId: ctx.sesion.usuarioId,
        refaccionariaId: tienda.id,
        descripcion: [s.pieza, c.marcaPieza, `${s.vehiculoMarca} ${s.vehiculoModelo} ${s.vehiculoAnio}`].filter(Boolean).join(" · ").slice(0, 255),
        cantidad: s.cantidad,
        precioUnitario: Number(c.precioUnitario).toFixed(2),
        subtotal: t.subtotal.toFixed(2),
        envio: t.envio.toFixed(2),
        total: t.total.toFixed(2),
        tipoEntrega: input.entrega,
        destinoDireccion: s.direccion,
        destinoLatitud: s.latitud,
        destinoLongitud: s.longitud,
      });
    }),

  mios: mecanico.query(async ({ ctx }) => {
    const db = getDb();
    return db.select({ p: pedidos, tienda: refaccionarias.nombre }).from(pedidos)
      .innerJoin(refaccionarias, eq(refaccionarias.id, pedidos.refaccionariaId))
      .where(eq(pedidos.mecanicoId, ctx.sesion.usuarioId)).orderBy(desc(pedidos.createdAt)).limit(50);
  }),

  detalle: mecanico
    .input(z.object({ id: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      let p = await pedidoPropio(db, input.id, ctx.sesion.usuarioId);
      const repartidor = await sincronizarPedido(db, p);
      p = await pedidoPropio(db, input.id, ctx.sesion.usuarioId);
      const [t] = await db.select().from(refaccionarias).where(eq(refaccionarias.id, p.refaccionariaId)).limit(1);
      return {
        pedido: p,
        tienda: { nombre: t.nombre, telefono: t.telefono, direccion: t.direccion, lat: Number(t.latitud), lng: Number(t.longitud) },
        repartidor,
      };
    }),

  cancelar: mecanico
    .input(z.object({ id: z.number().int(), motivo: z.string().trim().max(200).optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const p = await pedidoPropio(db, input.id, ctx.sesion.usuarioId);
      if (!["por_confirmar", "preparando", "listo_recoger"].includes(p.estado)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "El pedido ya va en camino o terminó; ya no se puede cancelar." });
      }
      if (p.domiriderOrderId) {
        try {
          await domirider().cancelar(p.domiriderOrderId, input.motivo || "El mecánico canceló en Birlo");
        } catch (e: any) {
          throw new TRPCError({ code: "BAD_REQUEST", message: `No se pudo cancelar el envío: ${e?.message ?? "intenta de nuevo"}` });
        }
      }
      await db.update(pedidos).set({ estado: "cancelado", motivoCancelacion: input.motivo || "Cancelado por el mecánico" }).where(eq(pedidos.id, p.id));
      return { ok: true };
    }),
});
