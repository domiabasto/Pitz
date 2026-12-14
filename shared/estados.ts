import type { EstadoPedido } from "../drizzle/schema";

/** Estado real que reporta DomiRider (`estadoReal` en GET /orders/:id/status). */
export type EstadoDomiRider = "pending" | "accepted" | "arrived_pickup" | "on_the_way" | "completed" | "cancelled";

/**
 * Traduce el estado de DomiRider al del pedido Birlo. Nunca regresa un pedido a un estado anterior
 * ni revive uno cancelado o entregado.
 */
export function estadoPedidoDesdeDomiRider(actual: EstadoPedido, dr: string | null | undefined): EstadoPedido {
  if (actual === "entregado" || actual === "cancelado") return actual;
  switch (dr) {
    case "completed": return "entregado";
    case "on_the_way": return "en_camino";
    case "cancelled": return "cancelado";
    default: return actual; // pending/accepted/arrived_pickup = sigue preparando
  }
}

export const ETIQUETA_ESTADO: Record<EstadoPedido, string> = {
  por_confirmar: "La tienda confirma existencia",
  preparando: "Preparando y buscando repartidor",
  listo_recoger: "Lista para recoger en mostrador",
  en_camino: "En camino",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export const ETIQUETA_DOMIRIDER: Record<string, string> = {
  pending: "Buscando repartidor",
  accepted: "Repartidor asignado, va a la tienda",
  arrived_pickup: "Repartidor en la tienda",
  on_the_way: "En camino a tu taller",
  completed: "Entregado",
  cancelled: "Envío cancelado",
};
