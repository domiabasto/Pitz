/**
 * Mapa gratuito: Leaflet + mosaicos de OpenStreetMap (sin llave ni costo).
 * Nota: si el uso crece mucho, cambiar `MOSAICOS` a un proveedor con plan gratuito propio (p. ej. MapTiler o Stadia)
 * para respetar la política de uso de los servidores de OSM.
 */
import L from "leaflet";
import { useEffect, useRef } from "react";

const MOSAICOS = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATRIBUCION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export type PinMapa = { id: string; lat: number; lng: number; etiqueta: string; mejor?: boolean };

export function Mapa({
  centro, pines = [], activo, onPin, onClicMapa, alto = "h-72", marcarCentro = true, ajustar = true,
  oscuro = false, clase = "rounded-2xl ring-1 ring-negro/10", relleno = [40, 40],
}: {
  centro: { lat: number; lng: number };
  pines?: PinMapa[];
  activo?: string | null;
  onPin?: (id: string) => void;
  onClicMapa?: (p: { lat: number; lng: number }) => void;
  alto?: string;
  marcarCentro?: boolean;
  ajustar?: boolean;
  /** Mosaicos de OSM en modo noche (filtro CSS, sin costo extra). */
  oscuro?: boolean;
  /** Clases del contenedor (bordes, sombra). */
  clase?: string;
  /** Margen en px [x, y] al encuadrar los pines. */
  relleno?: [number, number];
}) {
  const div = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const capa = useRef<L.LayerGroup | null>(null);
  const clic = useRef(onClicMapa);
  clic.current = onClicMapa;

  useEffect(() => {
    if (!div.current) return;
    const m = L.map(div.current, { zoomControl: true, attributionControl: true }).setView([centro.lat, centro.lng], 13);
    L.tileLayer(MOSAICOS, { maxZoom: 19, attribution: ATRIBUCION }).addTo(m);
    capa.current = L.layerGroup().addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => clic.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    mapa.current = m;
    return () => { m.remove(); mapa.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = mapa.current;
    const g = capa.current;
    if (!m || !g) return;
    g.clearLayers();
    if (marcarCentro) {
      L.marker([centro.lat, centro.lng], {
        icon: L.divIcon({ className: "pin-taller", html: "<div></div>", iconSize: [0, 0] }),
        zIndexOffset: 1000,
        interactive: false,
      }).addTo(g);
    }
    for (const p of pines) {
      const clase = ["pin-precio", p.mejor ? "mejor" : "", p.id === activo ? "activo" : ""].join(" ");
      L.marker([p.lat, p.lng], {
        icon: L.divIcon({ className: clase, html: `<div>${p.etiqueta}</div>`, iconSize: [0, 0] }),
        zIndexOffset: p.id === activo ? 2000 : p.mejor ? 1500 : 0,
      }).on("click", () => onPin?.(p.id)).addTo(g);
    }
    if (ajustar && pines.length) {
      const b = L.latLngBounds([[centro.lat, centro.lng], ...pines.map((p) => [p.lat, p.lng] as [number, number])]);
      m.fitBounds(b, { padding: relleno, maxZoom: 15 });
    } else if (!pines.length) {
      m.setView([centro.lat, centro.lng], m.getZoom());
    }
  }, [centro.lat, centro.lng, pines, activo, onPin, marcarCentro, ajustar]);

  return <div ref={div} className={`${alto} w-full overflow-hidden ${clase} ${oscuro ? "mapa-oscuro" : ""}`} />;
}
