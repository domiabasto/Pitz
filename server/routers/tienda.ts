/** Panel de la refaccionaria: solicitudes cercanas, cotizar, confirmar pedidos e inventario. */
import { TRPCError } from "@trpc/server";
import { and, desc, eq, gt, inArray, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { cotizaciones, inventario, pedidos, refaccionarias, solicitudes, usuarios } from "../../drizzle/schema";
import { distanciaKm } from "../../shared/geo";
import { leerInventarioCsv, textoBusquedaDe } from "../../shared/inventario-csv";
import { getDb, type Db } from "../db";
import { ENV } from "../env";
import { pedirRepartidor, sincronizarPedido } from "../servicios";
import { router, tienda } from "../trpc";
import { expirarSolicitudes } from "./solicitudes";

async function pedidoDeTienda(db: Db, id: number, refaccionariaId: number) {
  const [p] = await db.select().from(pedidos).where(and(eq(pedidos.id, id), eq(pedidos.refaccionariaId, refaccionariaId))).limit(1);
  if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "No encontramos ese pedido." });
  return p;
}

export const tiendaRouter = router({
  /** Solicitudes abiertas en el radio que esta tienda aún no cotiza. */
  solicitudesAbiertas: tienda.query(async ({ ctx }) => {
    const db = getDb();
    await expirarSolicitudes(db);
    const [t] = await db.select().from(refaccionarias).where(eq(refaccionarias.id, ctx.refaccionariaId)).limit(1);
    const yaCotizadas = db.select({ id: cotizaciones.solicitudId }).from(cotizaciones).where(eq(cotizaciones.refaccionariaId, ctx.refaccionariaId));
    const filas = await db.select({
      s: solicitudes,
      taller: usuarios.nombreTaller,
      cotizaciones: sql<number>`(select count(*) from ${cotizaciones} where ${cotizaciones.solicitudId} = ${solicitudes.id})`,
    }).from(solicitudes)
      .innerJoin(usuarios, eq(usuarios.id, solicitudes.mecanicoId))
      .where(and(eq(solicitudes.estado, "abierta"), gt(solicitudes.expiraAt, new Date()), notInArray(solicitudes.id, yaCotizadas)))
      .orderBy(desc(solicitudes.createdAt)).limit(200);
    const origen = { lat: Number(t.latitud), lng: Number(t.longitud) };
    return filas
      .map((f) => ({ ...f.s, taller: f.taller, cotizaciones: Number(f.cotizaciones), distanciaKm: Math.round(distanciaKm(origen, { lat: Number(f.s.latitud), lng: Number(f.s.longitud) }) * 10) / 10 }))
      .filter((f) => f.distanciaKm <= ENV.radioSolicitudKm)
      // No mandamos la ubicación exacta del taller a la tienda antes de que la elijan.
      .map(({ latitud: _la, longitud: _lo, direccion: _d, ...resto }) => resto);
  }),

  cotizar: tienda
    .input(z.object({
      solicitudId: z.number().int(),
      precioUnitario: z.number().positive().max(500_000),
      marcaPieza: z.string().trim().max(80).optional(),
      numeroParte: z.string().trim().max(80).optional(),
      minutosPreparacion: z.number().int().min(0).max(240).default(10),
      notas: z.string().trim().max(500).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [s] = await db.select().from(solicitudes).where(eq(solicitudes.id, input.solicitudId)).limit(1);
      if (!s || s.estado !== "abierta" || s.expiraAt < new Date()) throw new TRPCError({ code: "BAD_REQUEST", message: "La solicitud ya se cerró." });
      try {
        await db.insert(cotizaciones).values({
          solicitudId: s.id,
          refaccionariaId: ctx.refaccionariaId,
          usuarioId: ctx.sesion.usuarioId,
          precioUnitario: input.precioUnitario.toFixed(2),
          marcaPieza: input.marcaPieza || null,
          numeroParte: input.numeroParte || null,
          minutosPreparacion: input.minutosPreparacion,
          notas: input.notas || null,
        });
      } catch (e: any) {
        if (e?.code === "ER_DUP_ENTRY") throw new TRPCError({ code: "CONFLICT", message: "Tu tienda ya cotizó esta solicitud." });
        throw e;
      }
      return { ok: true };
    }),

  misCotizaciones: tienda.query(async ({ ctx }) => {
    const db = getDb();
    return db.select({ c: cotizaciones, s: { pieza: solicitudes.pieza, vehiculoMarca: solicitudes.vehiculoMarca, vehiculoModelo: solicitudes.vehiculoModelo, vehiculoAnio: solicitudes.vehiculoAnio, cantidad: solicitudes.cantidad, estado: solicitudes.estado } })
      .from(cotizaciones).innerJoin(solicitudes, eq(solicitudes.id, cotizaciones.solicitudId))
      .where(eq(cotizaciones.refaccionariaId, ctx.refaccionariaId)).orderBy(desc(cotizaciones.createdAt)).limit(50);
  }),

  pedidos: tienda.query(async ({ ctx }) => {
    const db = getDb();
    return db.select({ p: pedidos, taller: usuarios.nombreTaller, telefono: usuarios.telefono }).from(pedidos)
      .innerJoin(usuarios, eq(usuarios.id, pedidos.mecanicoId))
      .where(eq(pedidos.refaccionariaId, ctx.refaccionariaId)).orderBy(desc(pedidos.createdAt)).limit(100);
  }),

  /** La tienda confirma que tiene la pieza: si es envío se pide el repartidor; si es para recoger, queda apartada. */
  confirmarPedido: tienda
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const p = await pedidoDeTienda(db, input.id, ctx.refaccionariaId);
      if (p.estado !== "por_confirmar") throw new TRPCError({ code: "BAD_REQUEST", message: "Ese pedido ya fue confirmado o cancelado." });
      const nuevo = p.tipoEntrega === "recoger" ? "listo_recoger" : "preparando";
      const [r] = await db.update(pedidos).set({ estado: nuevo }).where(and(eq(pedidos.id, p.id), eq(pedidos.estado, "por_confirmar")));
      if (r.affectedRows === 0) throw new TRPCError({ code: "CONFLICT", message: "Ese pedido cambió; recarga." });
      if (p.inventarioId) {
        await db.update(inventario).set({ existencia: sql`greatest(${inventario.existencia} - ${p.cantidad}, 0)` }).where(eq(inventario.id, p.inventarioId));
      }
      if (nuevo === "preparando") await pedirRepartidor(db, { ...p, estado: nuevo });
      return { ok: true };
    }),

  reintentarEnvio: tienda
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const p = await pedidoDeTienda(db, input.id, ctx.refaccionariaId);
      if (p.estado !== "preparando" || p.domiriderOrderId) throw new TRPCError({ code: "BAD_REQUEST", message: "Ese pedido ya tiene repartidor o no está en preparación." });
      await pedirRepartidor(db, p);
      return { ok: true };
    }),

  rechazarPedido: tienda
    .input(z.object({ id: z.number().int(), motivo: z.string().trim().min(3).max(200), sinExistencia: z.boolean().default(true) }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const p = await pedidoDeTienda(db, input.id, ctx.refaccionariaId);
      if (p.estado !== "por_confirmar") throw new TRPCError({ code: "BAD_REQUEST", message: "Sólo se rechazan pedidos por confirmar." });
      await db.update(pedidos).set({ estado: "cancelado", motivoCancelacion: `Tienda: ${input.motivo}` }).where(eq(pedidos.id, p.id));
      // Si no tenía la pieza, su inventario estaba mal: la sacamos de la búsqueda hasta el próximo corte.
      if (input.sinExistencia && p.inventarioId) await db.update(inventario).set({ existencia: 0 }).where(eq(inventario.id, p.inventarioId));
      return { ok: true };
    }),

  /** Para «recoger»: el mecánico pasó y pagó en mostrador. */
  entregadoEnMostrador: tienda
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const p = await pedidoDeTienda(db, input.id, ctx.refaccionariaId);
      if (p.estado !== "listo_recoger") throw new TRPCError({ code: "BAD_REQUEST", message: "Ese pedido no está listo para recoger." });
      await db.update(pedidos).set({ estado: "entregado" }).where(eq(pedidos.id, p.id));
      return { ok: true };
    }),

  actualizarEstados: tienda.mutation(async ({ ctx }) => {
    const db = getDb();
    const activos = await db.select().from(pedidos).where(and(eq(pedidos.refaccionariaId, ctx.refaccionariaId), inArray(pedidos.estado, ["preparando", "en_camino"])));
    for (const p of activos) await sincronizarPedido(db, p);
    return { ok: true };
  }),

  // ─── Inventario ────────────────────────────────────────────────────────────
  resumenInventario: tienda.query(async ({ ctx }) => {
    const db = getDb();
    const [t] = await db.select().from(refaccionarias).where(eq(refaccionarias.id, ctx.refaccionariaId)).limit(1);
    const [c] = await db.select({
      articulos: sql<number>`count(*)`,
      conExistencia: sql<number>`sum(case when ${inventario.existencia} > 0 then 1 else 0 end)`,
    }).from(inventario).where(eq(inventario.refaccionariaId, ctx.refaccionariaId));
    return {
      fuente: t.fuenteInventario,
      sistemaErp: t.sistemaErp,
      ultimoCorte: t.ultimoCorteInventario,
      articulos: Number(c?.articulos ?? 0),
      conExistencia: Number(c?.conExistencia ?? 0),
    };
  }),

  /**
   * Sube el inventario desde un CSV (exportado de Excel o del sistema de la tienda).
   * `reemplazar`: lo que no venga en el archivo queda con existencia 0 (el archivo es el inventario completo).
   */
  subirInventario: tienda
    .input(z.object({ csv: z.string().min(10).max(15_000_000), reemplazar: z.boolean().default(true) }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const { filas, errores } = leerInventarioCsv(input.csv);
      if (!filas.length) throw new TRPCError({ code: "BAD_REQUEST", message: errores[0] ?? "El archivo no trae artículos válidos." });
      // A segundos enteros: la columna TIMESTAMP no guarda milisegundos y si no, todo quedaría «antes de ahora».
      const ahora = new Date(Math.floor(Date.now() / 1000) * 1000);
      for (let i = 0; i < filas.length; i += 500) {
        const lote = filas.slice(i, i + 500).map((f) => ({
          refaccionariaId: ctx.refaccionariaId,
          sku: f.sku,
          descripcion: f.descripcion,
          marca: f.marca,
          numeroParte: f.numeroParte,
          aplicaciones: f.aplicaciones,
          fotoUrl: f.fotoUrl,
          textoBusqueda: textoBusquedaDe(f),
          precio: f.precio.toFixed(2),
          existencia: f.existencia,
          actualizadoAt: ahora,
        }));
        await db.insert(inventario).values(lote).onDuplicateKeyUpdate({
          set: {
            descripcion: sql`values(${inventario.descripcion})`,
            marca: sql`values(${inventario.marca})`,
            numeroParte: sql`values(${inventario.numeroParte})`,
            aplicaciones: sql`values(${inventario.aplicaciones})`,
            fotoUrl: sql`values(${inventario.fotoUrl})`,
            textoBusqueda: sql`values(${inventario.textoBusqueda})`,
            precio: sql`values(${inventario.precio})`,
            existencia: sql`values(${inventario.existencia})`,
            actualizadoAt: sql`values(${inventario.actualizadoAt})`,
          },
        });
      }
      if (input.reemplazar) {
        await db.update(inventario).set({ existencia: 0 }).where(and(
          eq(inventario.refaccionariaId, ctx.refaccionariaId),
          sql`${inventario.actualizadoAt} < ${ahora}`,
        ));
      }
      await db.update(refaccionarias).set({ fuenteInventario: "archivo", ultimoCorteInventario: ahora }).where(eq(refaccionarias.id, ctx.refaccionariaId));
      return { cargados: filas.length, errores };
    }),
});
