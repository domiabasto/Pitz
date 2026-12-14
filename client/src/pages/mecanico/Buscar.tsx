import { Bike, Search, Store } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import type { Entrega, Resultado } from "@shared/ranking";
import { ConfirmarPedido } from "@/components/ConfirmarPedido";
import { Cargando, Error } from "@/components/Layout";
import { Radar } from "@/components/Radar";
import { trpc } from "@/lib/trpc";

/** Pantalla Buscar con el diseño «Radar» (propuesta 01 elegida por el dueño el 2026-12-14). */
export default function Buscar() {
  const [texto, setTexto] = useState("");
  const [q, setQ] = useState("");
  const [entrega, setEntrega] = useState<Entrega>("envio");
  const [elegido, setElegido] = useState<{ r: Resultado; entrega: Entrega } | null>(null);
  const [, ir] = useLocation();
  const busqueda = trpc.catalogo.buscar.useQuery({ q }, { enabled: q.length >= 2 });
  const comprar = trpc.pedidos.comprarInventario.useMutation({ onSuccess: (p) => ir(`/pedidos/${p.id}`) });
  const datos = q ? busqueda.data : undefined;

  return (
    <div className="-m-4 min-h-[calc(100dvh-6rem)] bg-negro">
      <div className="mx-auto max-w-2xl">
        <form onSubmit={(e) => { e.preventDefault(); setQ(texto.trim()); }} className="px-4 pb-3 pt-3">
          <div className="flex h-14 items-center gap-2 rounded-[18px] border border-white/10 bg-carbon pl-4 pr-1.5 focus-within:border-amarillo">
            <Search size={18} className="shrink-0 text-white/60" aria-hidden />
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Pieza y vehículo. Ej. balatas tsuru 2012"
              aria-label="¿Qué pieza buscas?" enterKeyHint="search" autoFocus
              className="min-w-0 flex-1 bg-transparent text-base font-medium text-white outline-none placeholder:text-white/40" />
            <div className="flex shrink-0 rounded-[13px] bg-negro p-[3px]" role="group" aria-label="Cómo la quieres">
              {(["envio", "recoger"] as const).map((e) => (
                <button key={e} type="button" onClick={() => setEntrega(e)} aria-pressed={entrega === e}
                  className={`flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold ${entrega === e ? "bg-amarillo text-negro" : "text-white/60"}`}>
                  {e === "envio" ? <><Bike size={14} aria-hidden /> Envío</> : <><Store size={14} aria-hidden /> Recojo</>}
                </button>
              ))}
            </div>
          </div>
        </form>

        {!q && (
          <div className="px-4 pb-10 pt-6 text-white">
            <p className="text-3xl font-black leading-tight tracking-tight">¿Qué pieza<br />necesitas hoy?</p>
            <p className="mt-3 max-w-md text-white/70">Te mostramos en el mapa cuánto cuesta en cada refaccionaria cerca de tu taller, con envío y tiempo de llegada. La que más te conviene sale en <span className="font-semibold text-amarillo">amarillo</span>.</p>
          </div>
        )}
        {q && busqueda.isLoading && <div className="text-white/70"><Cargando texto="Buscando en las refaccionarias…" /></div>}
        {busqueda.error && <div className="px-4 pb-4"><Error mensaje={busqueda.error.message} /></div>}

        {datos && (datos.resultados.length > 0 ? (
          <Radar taller={datos.taller} resultados={datos.resultados} entrega={entrega} ocupado={comprar.isPending}
            accion={(r, e) => setElegido({ r, entrega: e })}
            pie={<Cotizar q={q} tiendas={datos.tiendasCercanas} radioKm={datos.radioKm} />} />
        ) : (
          <div className="space-y-4 px-4 pb-8 pt-4">
            <p className="text-lg font-bold text-white">Ninguna refaccionaria tiene «{q}» cargada en su inventario cerca de ti.</p>
            <Cotizar q={q} tiendas={datos.tiendasCercanas} radioKm={datos.radioKm} />
          </div>
        ))}
      </div>

      {elegido && (
        <ConfirmarPedido
          r={elegido.r}
          entrega={elegido.entrega}
          conCantidad
          ocupado={comprar.isPending}
          error={comprar.error?.message}
          onCerrar={() => { setElegido(null); comprar.reset(); }}
          onConfirmar={(cantidad) => comprar.mutate({ inventarioId: Number(elegido.r.id.replace("inv-", "")), cantidad, entrega: elegido.entrega })}
        />
      )}
    </div>
  );
}

function Cotizar({ q, tiendas, radioKm }: { q: string; tiendas: number; radioKm: number }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl bg-amarillo p-4 text-negro sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm">
        <b>¿No la ves o quieres más opciones?</b> Pide cotización a {tiendas} refaccionaria{tiendas === 1 ? "" : "s"} en {radioKm} km.
      </p>
      <Link href={`/solicitudes/nueva?pieza=${encodeURIComponent(q)}`} className="btn-negro whitespace-nowrap">Pedir cotización</Link>
    </div>
  );
}
