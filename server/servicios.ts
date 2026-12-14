/** Lógica compartida entre routers: tallas, ubicación y creación de pedidos. */
import { TRPCError } from "@trpc/server";
import { and, eq, inArray } from "drizzle-orm";
import { pedidos, refaccionarias, usuarios, type Pedido } from "../drizzle/schema";
import { codigoPedido } from "../shared/codigo";
import { estadoPedidoDesdeDomiRider } from "../shared/estados";
import type { Db } from "./db";
import { domirider, ErrorDomiRider, type ClienteDomiRider } from "./domirider";

export async function tallerDe(db: Db, usuarioId: number) {
  const [u] = await db.select().from(usuarios).where(eq(usuarios.id, usuarioId)).limit(1);
  if (!u || u.latitud == null || u.longitud == null || !u.direccion) {
    throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Primero registra la dirección y ubicación de tu taller." });
  }
  return { usuario: u, lat: Number(u.latitud), lng: Number(u.longitud), direccion: u.direccion };
}

export async function tiendaActiva(db: Db, id: number) {
  const [t] = await db.select().from(refaccionarias).where(eq(refaccionarias.id, id)).limit(1);
  if (!t || !t.activa) throw new TRPCError({ code: "NOT_FOUND", message: "La refaccionaria no está disponible." });
  return t;
}

/** Inserta el pedido con un código BR- único (reintenta si choca). */
export async function insertarPedido(db: Db, valores: Omit<typeof pedidos.$inferInsert, "codigo">): Promise<{ id: number; codigo: string }> {
  for (let i = 0; i < 5; i++) {
    const codigo = codigoPedido();
    try {
      const [r] = await db.insert(pedidos).values({ ...valores, codigo });
      return { id: r.insertId, codigo };
    } catch (e: any) {
      if (e?.code !== "ER_DUP_ENTRY" || !String(e?.message).includes("pedidos_codigo")) throw e;
    }
  }
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "No se pudo generar el código del pedido." });
}

/** Pide el repartidor a DomiRider para un pedido confirmado por la tienda. Guarda el error si falla (se puede reintentar). */
export async function pedirRepartidor(db: Db, pedido: Pedido, dr: ClienteDomiRider = domirider()) {
  if (!dr.configurado()) {
    await db.update(pedidos).set({ errorEnvio: "DomiRider no está configurado en Birlo." }).where(eq(pedidos.id, pedido.id));
    return;
  }
  if (pedido.domiriderOrderId) return;
  const [tienda] = await db.select().from(refaccionarias).where(eq(refaccionarias.id, pedido.refaccionariaId)).limit(1);
  const [mec] = await db.select().from(usuarios).where(eq(usuarios.id, pedido.mecanicoId)).limit(1);
  try {
    const envio = await dr.crearEnvio({
      pedidoId: pedido.id,
      codigo: pedido.codigo,
      tienda: { nombre: tienda.nombre, telefono: tienda.telefono, direccion: tienda.direccion, lat: Number(tienda.latitud), lng: Number(tienda.longitud) },
      taller: { nombre: mec.nombreTaller ?? mec.nombre, telefono: mec.telefono, direccion: pedido.destinoDireccion, lat: Number(pedido.destinoLatitud), lng: Number(pedido.destinoLongitud) },
      descripcion: pedido.descripcion,
      cantidad: pedido.cantidad,
      precioUnitario: Number(pedido.precioUnitario),
      subtotal: Number(pedido.subtotal),
      envioCotizado: Number(pedido.envio),
    });
    const subtotal = Number(pedido.subtotal);
    await db.update(pedidos).set({
      domiriderOrderId: envio.deliveryOrderId,
      domiriderCodigo: envio.orderCode,
      domiriderEstado: "pending",
      envio: envio.envio.toFixed(2),
      total: (subtotal + envio.envio).toFixed(2),
      llegadaEstimada: envio.llegadaEstimada,
      repartidorNombre: envio.repartidorNombre,
      repartidorTelefono: envio.repartidorTelefono,
      errorEnvio: null,
    }).where(eq(pedidos.id, pedido.id));
  } catch (e) {
    const msg = e instanceof ErrorDomiRider ? e.message : "Error al pedir repartidor.";
    console.error(`[Birlo] pedido ${pedido.codigo}: no se pudo crear el envío`, e);
    await db.update(pedidos).set({ errorEnvio: msg.slice(0, 255) }).where(eq(pedidos.id, pedido.id));
  }
}

/** Trae el estado de DomiRider y lo refleja en el pedido. Regresa la ubicación del repartidor si la hay. */
export async function sincronizarPedido(db: Db, pedido: Pedido, dr: ClienteDomiRider = domirider()) {
  if (!pedido.domiriderOrderId || !dr.configurado()) return null;
  if (pedido.estado === "entregado" || pedido.estado === "cancelado") return null;
  try {
    const e = await dr.estado(pedido.domiriderOrderId);
    const nuevo = estadoPedidoDesdeDomiRider(pedido.estado, e.estadoReal);
    await db.update(pedidos).set({
      estado: nuevo,
      domiriderEstado: e.estadoReal,
      repartidorNombre: e.repartidorNombre ?? pedido.repartidorNombre,
      repartidorTelefono: e.repartidorTelefono ?? pedido.repartidorTelefono,
      llegadaEstimada: e.llegadaEstimada ?? pedido.llegadaEstimada,
      motivoCancelacion: nuevo === "cancelado" ? "DomiRider canceló el envío." : pedido.motivoCancelacion,
    }).where(eq(pedidos.id, pedido.id));
    return e.repartidorLat != null && e.repartidorLng != null ? { lat: e.repartidorLat, lng: e.repartidorLng } : null;
  } catch (e) {
    console.warn(`[Birlo] no se pudo consultar DomiRider para ${pedido.codigo}`, e);
    return null;
  }
}

/** Cada 20 s refleja el estado de los envíos activos (hasta que DomiRider nos mande avisos por webhook). */
export function iniciarSincronizacion(db: Db, intervaloMs = 20_000) {
  const dr = domirider();
  if (!dr.configurado()) return;
  let corriendo = false;
  setInterval(async () => {
    if (corriendo) return;
    corriendo = true;
    try {
      const activos = await db.select().from(pedidos)
        .where(and(inArray(pedidos.estado, ["preparando", "en_camino"])))
        .limit(200);
      for (const p of activos) await sincronizarPedido(db, p, dr);
    } finally {
      corriendo = false;
    }
  }, intervaloMs).unref();
}
