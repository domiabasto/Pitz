import { Search } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import type { Entrega, Resultado } from "@shared/ranking";
import { ConfirmarPedido } from "@/components/ConfirmarPedido";
import { Cargando, Error } from "@/components/Layout";
import { Resultados } from "@/components/Resultados";
import { trpc } from "@/lib/trpc";

export default function Buscar() {
  const [texto, setTexto] = useState("");
  const [q, setQ] = useState("");
  const [elegido, setElegido] = useState<{ r: Resultado; entrega: Entrega } | null>(null);
  const [, ir] = useLocation();
  const busqueda = trpc.catalogo.buscar.useQuery({ q }, { enabled: q.length >= 2 });
  const comprar = trpc.pedidos.comprarInventario.useMutation({ onSuccess: (p) => ir(`/pedidos/${p.id}`) });

  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); setQ(texto.trim()); }} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 text-gris" size={18} />
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="¿Qué pieza buscas? Ej. balatas tsuru, 7701..." className="campo pl-9" autoFocus />
        </div>
        <button className="btn-negro">Buscar</button>
      </form>

      {!q && (
        <div className="tarjeta bg-negro text-white">
          <p className="text-lg font-bold">Escribe la pieza y te mostramos dónde está más barata.</p>
          <p className="mt-1 text-sm text-white/70">Precio de la pieza, envío y tiempo de entrega de las refaccionarias cerca de tu taller. Si nadie la tiene cargada, pide cotización y te contestan en minutos.</p>
        </div>
      )}
      {busqueda.isLoading && q && <Cargando texto="Buscando en las refaccionarias…" />}
      <Error mensaje={busqueda.error?.message} />

      {busqueda.data && (
        <>
          {busqueda.data.resultados.length > 0 ? (
            <Resultados taller={busqueda.data.taller} resultados={busqueda.data.resultados} accion={(r, entrega) => setElegido({ r, entrega })} />
          ) : (
            <p className="tarjeta text-center">Ninguna refaccionaria tiene «{q}» cargada en su inventario cerca de ti.</p>
          )}
          <div className="tarjeta flex flex-col items-start gap-2 ring-2 ring-amarillo sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">
              <b>¿No la ves o quieres más opciones?</b> Pide cotización a {busqueda.data.tiendasCercanas} refaccionaria{busqueda.data.tiendasCercanas === 1 ? "" : "s"} en {busqueda.data.radioKm} km.
            </p>
            <Link href={`/solicitudes/nueva?pieza=${encodeURIComponent(q)}`} className="btn-amarillo whitespace-nowrap">Pedir cotización</Link>
          </div>
        </>
      )}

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
