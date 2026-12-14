import { ArrowLeft, Bike, Search, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import type { Entrega, Resultado } from "@shared/ranking";
import { ConfirmarPedido } from "@/components/ConfirmarPedido";
import { borrarRecientes, guardarReciente, Inicio, leerRecientes } from "@/components/Inicio";
import { Cargando, Error } from "@/components/Layout";
import { Radar } from "@/components/Radar";
import { trpc } from "@/lib/trpc";

/**
 * Inicio del mecánico. Sin búsqueda: pantalla de inicio (sin mapa). Al buscar: mapa «Radar»
 * (propuesta 01 elegida por el dueño el 2026-12-14) con botón para volver al inicio.
 */
export default function Buscar() {
  const [texto, setTexto] = useState("");
  const [q, setQ] = useState("");
  const [entrega, setEntrega] = useState<Entrega>("envio");
  const [recientes, setRecientes] = useState<string[]>(leerRecientes);
  const [elegido, setElegido] = useState<{ r: Resultado; entrega: Entrega } | null>(null);
  const [, ir] = useLocation();
  const busqueda = trpc.catalogo.buscar.useQuery({ q }, { enabled: q.length >= 2 });
  const comprar = trpc.pedidos.comprarInventario.useMutation({ onSuccess: (p) => ir(`/pedidos/${p.id}`) });
  const datos = q ? busqueda.data : undefined;

  const buscar = (valor: string) => {
    const limpio = valor.trim();
    if (limpio.length < 2) return;
    setTexto(limpio);
    // Una entrada en el historial: el «atrás» del celular regresa al inicio en vez de salir de la app.
    if (!q) history.pushState({ pitzBusqueda: true }, "");
    setQ(limpio);
    setRecientes(guardarReciente(limpio));
    window.scrollTo({ top: 0 });
  };
  const volver = () => {
    if (history.state?.pitzBusqueda) history.back();
    else { setQ(""); setTexto(""); }
  };
  useEffect(() => {
    const alRegresar = () => { setQ(""); setTexto(""); };
    window.addEventListener("popstate", alRegresar);
    return () => window.removeEventListener("popstate", alRegresar);
  }, []);

  return (
    <div className="-m-4 min-h-[calc(100dvh-6rem)] bg-negro">
      <div className="mx-auto max-w-2xl">
        <form onSubmit={(e) => { e.preventDefault(); buscar(texto); }} className={`px-4 ${q ? "pb-3 pt-3" : "pb-8 pt-7"}`}>
          {!q && <p className="mb-5 text-[32px] font-black leading-[1.05] tracking-tight text-white">¿Qué pieza<br />necesitas hoy?</p>}
          <div className="flex gap-2">
          {q && (
            <button type="button" onClick={volver} aria-label="Volver al inicio" className="flex h-14 w-12 shrink-0 items-center justify-center rounded-[18px] bg-carbon text-white">
              <ArrowLeft size={20} aria-hidden />
            </button>
          )}
          <div className="flex h-14 min-w-0 flex-1 items-center gap-2 rounded-[18px] border border-white/10 bg-carbon pl-4 pr-1.5 focus-within:border-amarillo">
            <Search size={18} className="shrink-0 text-white/60" aria-hidden />
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ej. balatas tsuru"
              aria-label="¿Qué pieza buscas?" enterKeyHint="search" 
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
          </div>
        </form>

        {!q && <Inicio recientes={recientes} onBuscar={buscar} onBorrarRecientes={() => { borrarRecientes(); setRecientes([]); }} />}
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
