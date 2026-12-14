/**
 * DomiRider SIMULADO para la vista previa pública (DOMIRIDER_SIMULADO=1). No llama a ninguna API.
 * El envío avanza solo con el tiempo para poder ver todo el flujo:
 *   0–1 min buscando repartidor · 1–3 asignado · 3–5 en la tienda · 5–12 en camino · 12+ entregado.
 * Se quita cuando exista la integración real con Domi (basta con no poner la variable).
 */
import { distanciaKm } from "../shared/geo";
import { envioEstimado, minutosEstimados, TABULADOR_RESPALDO } from "../shared/envio-estimado";
import type { ClienteDomiRider, DatosEnvio, EstadoEnvio } from "./domirider";

type Punto = { lat: number; lng: number };
const MIN = 60_000;
export const ETAPAS_SIMULADAS: { desdeMin: number; estado: string }[] = [
  { desdeMin: 0, estado: "pending" },
  { desdeMin: 1, estado: "accepted" },
  { desdeMin: 3, estado: "arrived_pickup" },
  { desdeMin: 5, estado: "on_the_way" },
  { desdeMin: 12, estado: "completed" },
];

export function estadoSimulado(minutos: number): string {
  let e = ETAPAS_SIMULADAS[0].estado;
  for (const x of ETAPAS_SIMULADAS) if (minutos >= x.desdeMin) e = x.estado;
  return e;
}

/** El id lleva la hora de creación, así el avance sobrevive a un reinicio del servidor. */
export function idSimulado(pedidoId: number, ahora = Date.now()) {
  return `sim_${pedidoId}_${ahora.toString(36)}`;
}
function creadoDe(id: string): number | null {
  const m = /^sim_\d+_([0-9a-z]+)$/.exec(id);
  return m ? parseInt(m[1], 36) : null;
}

export function crearClienteSimulado(reloj: () => number = Date.now): ClienteDomiRider {
  const rutas = new Map<string, { tienda: Punto; taller: Punto }>();
  const cancelados = new Set<string>();

  return {
    configurado: () => true,
    async tabulador() {
      return TABULADOR_RESPALDO;
    },
    async cotizar(origen: Punto, destino: Punto) {
      const km = distanciaKm(origen, destino);
      return { envio: envioEstimado(TABULADOR_RESPALDO, km), minutos: minutosEstimados(km), distanciaKm: Math.round(km * 10) / 10 };
    },
    async crearEnvio(d: DatosEnvio) {
      const ahora = reloj();
      const id = idSimulado(d.pedidoId, ahora);
      rutas.set(id, { tienda: { lat: d.tienda.lat, lng: d.tienda.lng }, taller: { lat: d.taller.lat, lng: d.taller.lng } });
      const km = distanciaKm(d.tienda, d.taller);
      return {
        deliveryOrderId: id,
        orderCode: `DEMO-${d.codigo.replace(/^PZ-/, "")}`,
        envio: envioEstimado(TABULADOR_RESPALDO, km),
        llegadaEstimada: new Date(ahora + 12 * MIN),
        repartidorNombre: null,
        repartidorTelefono: null,
      };
    },
    async estado(id: string): Promise<EstadoEnvio> {
      const creado = creadoDe(id) ?? reloj();
      const min = (reloj() - creado) / MIN;
      const estadoReal = cancelados.has(id) ? "cancelled" : estadoSimulado(min);
      const asignado = estadoReal !== "pending" && estadoReal !== "cancelled";
      const ruta = rutas.get(id);
      let pos: Punto | null = null;
      if (ruta && asignado) {
        if (estadoReal === "on_the_way") {
          const t = Math.min(1, Math.max(0, (min - 5) / 7));
          pos = { lat: ruta.tienda.lat + (ruta.taller.lat - ruta.tienda.lat) * t, lng: ruta.tienda.lng + (ruta.taller.lng - ruta.tienda.lng) * t };
        } else if (estadoReal === "completed") pos = ruta.taller;
        else pos = ruta.tienda;
      }
      return {
        estadoReal,
        repartidorNombre: asignado ? "Repartidor demo" : null,
        repartidorTelefono: asignado ? "8100000000" : null,
        repartidorLat: pos?.lat ?? null,
        repartidorLng: pos?.lng ?? null,
        llegadaEstimada: new Date(creado + 12 * MIN),
      };
    },
    async cancelar(id: string) {
      cancelados.add(id);
    },
  };
}
