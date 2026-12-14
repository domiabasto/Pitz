/**
 * Pantalla Buscar, diseño «Radar»: mapa noche con pines de precio y una hoja blanca que sube con la opción
 * que más le conviene al mecánico (o la que tocó en el mapa), lista para pedir. Abajo, el resto ordenable/filtrable.
 * Las cotizaciones siguen usando `Resultados` (lista clásica).
 */
import { SlidersHorizontal, Star } from "lucide-react";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { pesos } from "@shared/dinero";
import { filtrar, marcasDisponibles, ordenar, totalPara, type Entrega, type Orden, type Resultado } from "@shared/ranking";
import { FotoPieza } from "./FotoPieza";
import { Mapa, type PinMapa } from "./Mapa";

const ORDENES: { v: Orden; t: string }[] = [
  { v: "mejor", t: "Te conviene" },
  { v: "total", t: "Total" },
  { v: "precio", t: "Pieza" },
  { v: "envio", t: "Envío" },
  { v: "cerca", t: "Distancia" },
];

const sinCentavos = (n: number) => pesos(n).replace(".00", "");

function horaLlegada(min: number): string {
  return new Date(Date.now() + min * 60_000).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
}

function marcaYParte(r: Resultado): string {
  return [r.marca, r.numeroParte && `#${r.numeroParte}`].filter(Boolean).join(" ") || "Marca sin especificar";
}

export function Radar<R extends Resultado>({
  taller, resultados, entrega, accion, ocupado, pie,
}: {
  taller: { lat: number; lng: number };
  resultados: R[];
  entrega: Entrega;
  accion: (r: R, entrega: Entrega) => void;
  ocupado?: boolean;
  pie?: ReactNode;
}) {
  const [orden, setOrden] = useState<Orden>("mejor");
  const [marcas, setMarcas] = useState<string[]>([]);
  const [precioMax, setPrecioMax] = useState("");
  const [verFiltros, setVerFiltros] = useState(false);
  const [activo, setActivo] = useState<string | null>(null);

  const disponibles = useMemo(() => marcasDisponibles(resultados), [resultados]);
  const lista = useMemo(
    () => ordenar(filtrar(resultados, { marcas, precioMax: precioMax ? Number(precioMax) : null }), orden, entrega) as R[],
    [resultados, marcas, precioMax, orden, entrega],
  );
  const mejor = useMemo(() => (ordenar(lista, "mejor", entrega)[0] as R | undefined) ?? null, [lista, entrega]);
  const destacada = lista.find((r) => r.id === activo) ?? mejor;
  const resto = lista.filter((r) => r.id !== destacada?.id);
  const masBarata = useMemo(() => Math.min(...lista.map((r) => totalPara(r, entrega))), [lista, entrega]);

  // Un pin por tienda con su opción más conveniente; la destacada siempre tiene su pin.
  const pines: PinMapa[] = useMemo(() => {
    const porTienda = new Map<number, R>();
    for (const r of ordenar(lista, "mejor", entrega) as R[]) if (!porTienda.has(r.refaccionariaId)) porTienda.set(r.refaccionariaId, r);
    if (destacada) porTienda.set(destacada.refaccionariaId, destacada);
    return [...porTienda.values()].map((r) => ({
      id: r.id, lat: r.lat, lng: r.lng, etiqueta: sinCentavos(totalPara(r, entrega)), mejor: r.id === mejor?.id,
    }));
  }, [lista, entrega, mejor, destacada]);

  // Desde el mapa: sólo cambia la tarjeta. Desde la lista: sube para ver el pin y la tarjeta juntos.
  const elegirEnMapa = useCallback((id: string) => setActivo(id), []);
  const elegirEnLista = (id: string) => {
    setActivo(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const alternarMarca = (m: string) => setMarcas((xs) => (xs.includes(m) ? xs.filter((x) => x !== m) : [...xs, m]));
  const filtrosActivos = marcas.length + (precioMax ? 1 : 0);

  return (
    <div>
      <div className="relative z-0">
        <Mapa centro={taller} pines={pines} activo={destacada?.id ?? null} onPin={elegirEnMapa} oscuro clase="" relleno={[56, 64]} alto="h-[46vh] min-h-72 max-h-[520px]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[450] h-16 bg-gradient-to-b from-negro to-transparent" />
      </div>

      <div className="relative z-10 -mt-7 rounded-t-[28px] bg-white px-5 pb-8 pt-2.5">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-negro/15" />

        {destacada ? (
          <Destacada r={destacada} entrega={entrega} esMejor={destacada.id === mejor?.id} extra={totalPara(destacada, entrega) - masBarata}
            ocupado={ocupado} onPedir={() => accion(destacada, entrega)} onVerMejor={mejor && destacada.id !== mejor.id ? () => setActivo(null) : undefined} />
        ) : (
          <p className="py-6 text-center text-gris">Ningún resultado con esos filtros.</p>
        )}

        <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {ORDENES.map((o) => (
            <button key={o.v} onClick={() => setOrden(o.v)} aria-pressed={orden === o.v}
              className={`h-9 shrink-0 rounded-full px-4 text-sm font-semibold ${orden === o.v ? "bg-negro text-white" : "border border-negro/15 bg-white"}`}>{o.t}</button>
          ))}
          <button onClick={() => setVerFiltros((v) => !v)} aria-expanded={verFiltros}
            className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${filtrosActivos ? "bg-amarillo" : "border border-negro/15 bg-white"}`}>
            <SlidersHorizontal size={15} /> Filtros{filtrosActivos ? ` (${filtrosActivos})` : ""}
          </button>
        </div>

        {verFiltros && (
          <div className="mt-3 space-y-3 rounded-2xl bg-humo p-4">
            {disponibles.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">Marca</span>
                {disponibles.map((m) => (
                  <button key={m} onClick={() => alternarMarca(m)} aria-pressed={marcas.includes(m)}
                    className={`h-8 rounded-full px-3 text-sm font-medium ${marcas.includes(m) ? "bg-negro text-white" : "border border-negro/15 bg-white"}`}>{m}</button>
                ))}
              </div>
            )}
            <label className="flex items-center gap-2 text-sm font-semibold">
              Pieza hasta $
              <input inputMode="numeric" value={precioMax} onChange={(e) => setPrecioMax(e.target.value.replace(/\D/g, ""))} placeholder="sin límite" className="campo w-32 py-1.5 font-normal" />
            </label>
          </div>
        )}

        {resto.length > 0 && (
          <ul className="mt-3">
            {resto.map((r) => (
              <li key={r.id} className="border-t border-negro/[.07] first:border-t-0">
                <button onClick={() => elegirEnLista(r.id)} className="flex w-full items-center gap-3 py-3 text-left">
                  <FotoPieza url={r.fotoUrl} alt={r.descripcion} tam={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{r.tienda}</span>
                    <span className="block truncate text-xs text-gris">
                      {marcaYParte(r)} · {r.distanciaKm} km{entrega === "envio" ? ` · ~${r.minutos} min` : ""}
                    </span>
                  </span>
                  <span className="text-lg font-bold tracking-tight">{sinCentavos(totalPara(r, entrega))}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {entrega === "envio" && lista.length > 0 && <p className="mt-3 text-xs text-gris">Envío estimado con el tabulador de DomiRider. El definitivo se confirma al pedir.</p>}
        {pie && <div className="mt-5">{pie}</div>}
      </div>
    </div>
  );
}

function Destacada({ r, entrega, esMejor, extra, ocupado, onPedir, onVerMejor }: {
  r: Resultado; entrega: Entrega; esMejor: boolean; extra: number; ocupado?: boolean; onPedir: () => void; onVerMejor?: () => void;
}) {
  const envio = entrega === "envio";
  const minutos = envio ? r.minutos : Math.max(3, Math.round(r.distanciaKm * 2));
  return (
    <div>
      <div className="flex items-start gap-3">
        <FotoPieza url={r.fotoUrl} alt={r.descripcion} tam={64} />
        <div className="min-w-0 flex-1">
          {esMejor ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-amarillo px-2 py-0.5 text-[11px] font-extrabold tracking-wide"><Star size={11} fill="currentColor" /> TE CONVIENE MÁS</span>
          ) : (
            <span className="inline-block rounded-md bg-negro px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-white">SELECCIONADA</span>
          )}
          <p className="mt-1 line-clamp-2 font-bold leading-tight">{r.tienda}</p>
          <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-gris">{r.descripcion} · {marcaYParte(r)}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[28px] font-black leading-none tracking-tight">{sinCentavos(totalPara(r, entrega))}</p>
          <p className="mt-1 text-xs text-gris">{envio ? `${sinCentavos(r.precio)} + ${sinCentavos(r.envio)} envío` : "pagas en mostrador"}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Dato titulo={envio ? "Llega" : "Manejando"} valor={`~${minutos} min`} />
        <Dato titulo="Distancia" valor={`${r.distanciaKm} km`} />
        <Dato titulo="vs. más barata" valor={extra > 0 ? `+${sinCentavos(extra)}` : "La más barata"} />
      </div>
      {r.existencia != null && <p className="mt-2 text-xs text-gris">{r.existencia} en existencia</p>}

      <button disabled={ocupado} onClick={onPedir} className="btn-negro mt-3 h-14 w-full rounded-2xl text-base">
        {envio ? `Pedir · llega ${horaLlegada(r.minutos)}` : "Apartar y paso por ella"}
      </button>
      {onVerMejor && <button onClick={onVerMejor} className="mt-2 w-full py-2 text-sm font-semibold text-gris underline">Ver la que más te conviene</button>}
    </div>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-xl bg-humo px-3 py-2.5">
      <p className="text-[11px] text-gris">{titulo}</p>
      <p className="truncate text-[15px] font-bold">{valor}</p>
    </div>
  );
}
