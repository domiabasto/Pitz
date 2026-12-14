/**
 * Cliente de la API externa de DomiRider (header X-API-Key).
 * Endpoints usados: POST /calculate-fee, POST /orders, GET /orders/:id/status, POST /orders/:id/cancel.
 * Pago: efectivo. El repartidor le paga a la refaccionaria el subtotal al recoger (orderTotal) y le cobra al mecánico
 * subtotal + envío al entregar. Si faltan DOMIRIDER_API_URL/KEY, `configurado()` es false y no se llama a nada.
 */
import { ENV } from "./env";
import { TABULADOR_RESPALDO, type Tabulador } from "../shared/envio-estimado";
import { crearClienteSimulado } from "./domirider-simulado";

type Fetch = typeof fetch;
type Punto = { lat: number; lng: number };

export type CotizacionEnvio = { envio: number; minutos: number; distanciaKm: number };

export type DatosEnvio = {
  pedidoId: number;
  codigo: string;
  tienda: { nombre: string; telefono: string; direccion: string; lat: number; lng: number };
  taller: { nombre: string; telefono: string; direccion: string; lat: number; lng: number };
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  envioCotizado: number;
  notas?: string | null;
};

export type EnvioCreado = {
  deliveryOrderId: string;
  orderCode: string | null;
  envio: number;
  llegadaEstimada: Date | null;
  repartidorNombre: string | null;
  repartidorTelefono: string | null;
};

export type EstadoEnvio = {
  estadoReal: string;
  repartidorNombre: string | null;
  repartidorTelefono: string | null;
  repartidorLat: number | null;
  repartidorLng: number | null;
  llegadaEstimada: Date | null;
};

export class ErrorDomiRider extends Error {
  constructor(mensaje: string, public status?: number) {
    super(mensaje);
  }
}

/** Cuerpo de POST /orders. Separado para probarlo sin red. */
export function cuerpoCrearEnvio(d: DatosEnvio) {
  return {
    externalOrderId: `pitz_${d.pedidoId}`,
    displayCode: d.codigo,
    originName: d.tienda.nombre,
    originPhone: d.tienda.telefono,
    originAddress: d.tienda.direccion,
    originLatitude: d.tienda.lat,
    originLongitude: d.tienda.lng,
    customerName: d.taller.nombre,
    customerPhone: d.taller.telefono,
    customerAddress: d.taller.direccion,
    customerLatitude: d.taller.lat,
    customerLongitude: d.taller.lng,
    orderTotal: d.subtotal, // lo que el repartidor paga en la tienda
    orderItems: [{ name: d.descripcion, quantity: d.cantidad, price: d.precioUnitario }],
    quotedDeliveryFee: d.envioCotizado,
    serviceType: "standard",
    notes: [`Pitz ${d.codigo}: refacción para taller. Pagar ${d.subtotal.toFixed(2)} en mostrador.`, d.notas].filter(Boolean).join(" · "),
  };
}

export function crearClienteDomiRider(opts: { url?: string; key?: string; fetchImpl?: Fetch } = {}) {
  const url = (opts.url ?? ENV.domiriderUrl).replace(/\/+$/, "");
  const key = opts.key ?? ENV.domiriderKey;
  const f = opts.fetchImpl ?? fetch;

  async function llamar<T>(metodo: "GET" | "POST", ruta: string, cuerpo?: unknown): Promise<T> {
    let res: Response;
    try {
      res = await f(`${url}${ruta}`, {
        method: metodo,
        headers: { "Content-Type": "application/json", "X-API-Key": key },
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (e) {
      throw new ErrorDomiRider(`DomiRider no responde: ${String(e)}`);
    }
    const datos = (await res.json().catch(() => ({}))) as any;
    if (!res.ok) throw new ErrorDomiRider(datos?.mensaje ?? datos?.error ?? `DomiRider respondió ${res.status}`, res.status);
    return datos as T;
  }

  const num = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
  const fecha = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v) : null);

  let tabuladorCache: { t: Tabulador; hasta: number } | null = null;

  return {
    configurado: () => Boolean(url && key),

    /** Tabulador público (GET /pricing), en caché 10 min. Si DomiRider no responde, uno de respaldo. */
    async tabulador(): Promise<Tabulador> {
      if (tabuladorCache && tabuladorCache.hasta > Date.now()) return tabuladorCache.t;
      let t = TABULADOR_RESPALDO;
      if (url) {
        try {
          const r = await llamar<any>("GET", "/pricing");
          const s = (r.services ?? []).find((x: any) => x.serviceType === "standard") ?? r.services?.[0];
          if (s && Number.isFinite(Number(s.basePrice))) {
            t = {
              basePrice: Number(s.basePrice),
              costPerKm: Number(s.costPerKm),
              kmTiers: Array.isArray(s.kmTiers) ? s.kmTiers : null,
              minimo: TABULADOR_RESPALDO.minimo,
              slaMinutes: s.slaMinutes ?? null,
            };
          }
        } catch (e) {
          console.warn("[Pitz] no se pudo leer el tabulador de DomiRider; uso el de respaldo", e);
        }
      }
      tabuladorCache = { t, hasta: Date.now() + 10 * 60_000 };
      return t;
    },

    async cotizar(origen: Punto, destino: Punto): Promise<CotizacionEnvio> {
      const r = await llamar<any>("POST", "/calculate-fee", {
        originLatitude: origen.lat,
        originLongitude: origen.lng,
        customerLatitude: destino.lat,
        customerLongitude: destino.lng,
        serviceType: "standard",
      });
      if (r.available === false) throw new ErrorDomiRider("DomiRider no tiene servicio para esa ruta.");
      return { envio: Number(r.totalFee), minutos: Number(r.estimatedMinutes ?? 0), distanciaKm: Number(r.distanceKm ?? 0) };
    },

    async crearEnvio(d: DatosEnvio): Promise<EnvioCreado> {
      const r = await llamar<any>("POST", "/orders", cuerpoCrearEnvio(d));
      if (!r.deliveryOrderId) throw new ErrorDomiRider("DomiRider no regresó el número de envío.");
      return {
        deliveryOrderId: String(r.deliveryOrderId),
        orderCode: r.orderCode ?? null,
        envio: Number(r.deliveryFee ?? r.totalFee ?? d.envioCotizado),
        llegadaEstimada: fecha(r.estimatedArrival),
        repartidorNombre: r.riderName ?? null,
        repartidorTelefono: r.riderPhone ?? null,
      };
    },

    async estado(deliveryOrderId: string): Promise<EstadoEnvio> {
      const r = await llamar<any>("GET", `/orders/${encodeURIComponent(deliveryOrderId)}/status`);
      return {
        estadoReal: String(r.estadoReal ?? r.status ?? "pending"),
        repartidorNombre: r.riderName ?? null,
        repartidorTelefono: r.riderPhone ?? null,
        repartidorLat: num(r.riderLatitude),
        repartidorLng: num(r.riderLongitude),
        llegadaEstimada: fecha(r.estimatedArrival),
      };
    },

    async cancelar(deliveryOrderId: string, motivo: string): Promise<void> {
      await llamar("POST", `/orders/${encodeURIComponent(deliveryOrderId)}/cancel`, {
        cancellationId: `pitz_cancel_${deliveryOrderId}`,
        reason: motivo,
      });
    },
  };
}

export type ClienteDomiRider = ReturnType<typeof crearClienteDomiRider>;
let cliente: ClienteDomiRider | null = null;
export function domirider(): ClienteDomiRider {
  return (cliente ??= ENV.domiriderSimulado ? crearClienteSimulado() : crearClienteDomiRider());
}
