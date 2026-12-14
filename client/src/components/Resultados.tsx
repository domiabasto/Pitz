/**
 * Mapa con pines de precio + lista ordenada por lo que más le conviene al mecánico, con filtros.
 * Se usa igual para inventario real (búsqueda) y para cotizaciones de una solicitud.
 */
import { Bike, Clock, MapPin, Store } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { pesos } from "@shared/dinero";
import { filtrar, marcasDisponibles, ordenar, totalPara, type Entrega, type Orden, type Resultado } from "@shared/ranking";
import { Mapa, type PinMapa } from "./Mapa";

const ORDENES: { v: Orden; t: string }[] = [
  { v: "mejor", t: "Te conviene más" },
  { v: "total", t: "Total más bajo" },
  { v: "precio", t: "Pieza más barata" },
  { v: "envio", t: "Envío más barato" },
  { v: "cerca", t: "Más cerca" },
];

function hace(d: Date | null): string {
  if (!d) return "sin fecha";
  const min = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (min < 60) return `hace ${Math.max(min, 1)} min`;
  const h = Math.round(min / 60);
  return h < 48 ? `hace ${h} h` : `hace ${Math.round(h / 24)} días`;
}

export function Resultados<R extends Resultado>({
  taller, resultados, accion, etiquetaAccion = "Pedir", ocupado,
}: {
  taller: { lat: number; lng: number };
  resultados: R[];
  accion: (r: R, entrega: Entrega) => void;
  etiquetaAccion?: string;
  ocupado?: boolean;
}) {
  const [entrega, setEntrega] = useState<Entrega>("envio");
  const [orden, setOrden] = useState<Orden>("mejor");
  const [marcas, setMarcas] = useState<string[]>([]);
  const [precioMax, setPrecioMax] = useState<string>("");
  const [activo, setActivo] = useState<string | null>(null);

  const disponibles = useMemo(() => marcasDisponibles(resultados), [resultados]);
  const lista = useMemo(
    () => ordenar(filtrar(resultados, { marcas, precioMax: precioMax ? Number(precioMax) : null }), orden, entrega) as R[],
    [resultados, marcas, precioMax, orden, entrega],
  );
  const mejorId = useMemo(() => (ordenar(lista, "mejor", entrega)[0]?.id ?? null), [lista, entrega]);

  // Un pin por tienda: muestra su opción más conveniente.
  const pines: PinMapa[] = useMemo(() => {
    const porTienda = new Map<number, R>();
    for (const r of lista) if (!porTienda.has(r.refaccionariaId)) porTienda.set(r.refaccionariaId, r);
    return [...porTienda.values()].map((r) => ({
      id: r.id, lat: r.lat, lng: r.lng, etiqueta: pesos(totalPara(r, entrega)).replace(".00", ""), mejor: r.id === mejorId,
    }));
  }, [lista, entrega, mejorId]);

  const alTocarPin = useCallback((id: string) => {
    setActivo(id);
    document.getElementById(`res-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  const alternarMarca = (m: string) => setMarcas((xs) => (xs.includes(m) ? xs.filter((x) => x !== m) : [...xs, m]));

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 ring-1 ring-negro/10">
        {(["envio", "recoger"] as const).map((e) => (
          <button key={e} onClick={() => setEntrega(e)} className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold ${entrega === e ? "bg-negro text-white" : "text-gris"}`}>
            {e === "envio" ? <><Bike size={16} /> Que me la lleven</> : <><Store size={16} /> Paso a recoger</>}
          </button>
        ))}
      </div>

      <Mapa centro={taller} pines={pines} activo={activo} onPin={alTocarPin} alto="h-72 md:h-96" />
      <p className="text-xs text-gris">
        {entrega === "envio" ? "Los pines muestran pieza + envío estimado. " : "Los pines muestran el precio de la pieza. "}
        <span className="rounded bg-amarillo px-1 font-semibold text-negro">Amarillo</span> = lo que más te conviene.
      </p>

      <div className="space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {ORDENES.map((o) => (
            <button key={o.v} onClick={() => setOrden(o.v)} className={`chip whitespace-nowrap ${orden === o.v ? "border-negro bg-negro text-white" : "border-negro/15 bg-white"}`}>{o.t}</button>
          ))}
        </div>
        {disponibles.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-gris">Marca:</span>
            {disponibles.map((m) => (
              <button key={m} onClick={() => alternarMarca(m)} className={`chip ${marcas.includes(m) ? "border-amarillo bg-amarillo" : "border-negro/15 bg-white"}`}>{m}</button>
            ))}
          </div>
        )}
        <label className="flex items-center gap-2 text-sm text-gris">
          Pieza hasta $
          <input inputMode="numeric" value={precioMax} onChange={(e) => setPrecioMax(e.target.value.replace(/\D/g, ""))} placeholder="sin límite" className="campo w-32 py-1.5" />
        </label>
      </div>

      <ul className="space-y-2">
        {lista.map((r) => (
          <li key={r.id} id={`res-${r.id}`}>
            <div onClick={() => setActivo(r.id)} className={`tarjeta cursor-pointer ${r.id === activo ? "ring-2 ring-amarillo" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {r.id === mejorId && <span className="mb-1 inline-block rounded-full bg-amarillo px-2 py-0.5 text-xs font-bold">Te conviene más</span>}
                  <p className="font-semibold leading-tight">{r.descripcion}</p>
                  <p className="text-sm text-gris">{[r.marca, r.numeroParte && `#${r.numeroParte}`].filter(Boolean).join(" · ") || "Marca sin especificar"}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="flex items-center gap-1"><Store size={14} />{r.tienda}</span>
                    <span className="flex items-center gap-1 text-gris"><MapPin size={14} />{r.distanciaKm} km</span>
                    {entrega === "envio" && <span className="flex items-center gap-1 text-gris"><Clock size={14} />~{r.minutos} min</span>}
                  </p>
                  <p className="mt-1 text-xs text-gris">
                    {r.existencia != null ? `${r.existencia} en existencia · inventario ${hace(r.corteInventario)}` : `Cotizado ${hace(r.corteInventario)}`}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xl font-black">{pesos(totalPara(r, entrega))}</p>
                  {entrega === "envio" ? (
                    <p className="text-xs text-gris">{pesos(r.precio)} + {pesos(r.envio)} envío*</p>
                  ) : (
                    <p className="text-xs text-gris">pagas en mostrador</p>
                  )}
                  <button disabled={ocupado} onClick={(e) => { e.stopPropagation(); accion(r, entrega); }} className="btn-amarillo mt-2 px-3 py-2 text-sm">{etiquetaAccion}</button>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {entrega === "envio" && lista.length > 0 && <p className="text-xs text-gris">*Envío estimado con el tabulador de DomiRider. El definitivo se confirma al pedir.</p>}
      {!lista.length && resultados.length > 0 && <p className="py-4 text-center text-gris">Ningún resultado con esos filtros.</p>}
    </div>
  );
}
