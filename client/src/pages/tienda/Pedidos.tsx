import { useState } from "react";
import { pesos } from "@shared/dinero";
import { ETIQUETA_DOMIRIDER } from "@shared/estados";
import { EstadoPedido } from "@/components/EstadoPedido";
import { Cargando, Error } from "@/components/Layout";
import { trpc } from "@/lib/trpc";

export default function TiendaPedidos() {
  const utils = trpc.useUtils();
  const q = trpc.tienda.pedidos.useQuery(undefined, { refetchInterval: 10000 });
  const listo = () => utils.tienda.pedidos.invalidate();
  const confirmar = trpc.tienda.confirmarPedido.useMutation({ onSuccess: listo });
  const rechazar = trpc.tienda.rechazarPedido.useMutation({ onSuccess: listo });
  const reintentar = trpc.tienda.reintentarEnvio.useMutation({ onSuccess: listo });
  const mostrador = trpc.tienda.entregadoEnMostrador.useMutation({ onSuccess: listo });
  const [error, setError] = useState<string>();
  const onError = { onError: (e: { message: string }) => setError(e.message) };

  if (q.isLoading) return <Cargando />;
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-black">Pedidos</h1>
      <Error mensaje={error} />
      {!q.data?.length && <p className="tarjeta text-center text-gris">Aún no hay pedidos.</p>}
      {q.data?.map(({ p, taller, telefono }) => (
        <div key={p.id} className={`tarjeta ${p.estado === "por_confirmar" ? "ring-2 ring-amarillo" : ""}`}>
          <div className="flex justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-gris">{p.codigo} · {p.tipoEntrega === "envio" ? "Envío DomiRider" : "Pasa a recoger"}</p>
              <p className="font-semibold">{p.cantidad} × {p.descripcion}</p>
              <p className="text-sm text-gris">{taller} · <a className="underline" href={`tel:${telefono}`}>{telefono}</a></p>
              <EstadoPedido estado={p.estado} />
              {p.tipoEntrega === "envio" && p.domiriderEstado && <p className="text-sm">{ETIQUETA_DOMIRIDER[p.domiriderEstado] ?? p.domiriderEstado}{p.repartidorNombre ? ` · ${p.repartidorNombre}` : ""}</p>}
              {p.errorEnvio && <p className="text-sm text-red-700">No se pidió repartidor: {p.errorEnvio}</p>}
            </div>
            <div className="shrink-0 text-right">
              <p className="text-lg font-black">{pesos(p.subtotal)}</p>
              <p className="text-xs text-gris">{p.tipoEntrega === "envio" ? "te paga el repartidor" : "cobras en mostrador"}</p>
            </div>
          </div>
          {p.estado === "por_confirmar" && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button className="btn-borde" disabled={rechazar.isPending} onClick={() => rechazar.mutate({ id: p.id, motivo: "No tenemos la pieza", sinExistencia: true }, onError)}>No la tengo</button>
              <button className="btn-amarillo" disabled={confirmar.isPending} onClick={() => confirmar.mutate({ id: p.id }, onError)}>Sí la tengo</button>
            </div>
          )}
          {p.estado === "preparando" && !p.domiriderOrderId && (
            <button className="btn-negro mt-3 w-full" disabled={reintentar.isPending} onClick={() => reintentar.mutate({ id: p.id }, onError)}>Pedir repartidor otra vez</button>
          )}
          {p.estado === "listo_recoger" && (
            <button className="btn-negro mt-3 w-full" disabled={mostrador.isPending} onClick={() => mostrador.mutate({ id: p.id }, onError)}>Ya la recogió y pagó</button>
          )}
        </div>
      ))}
    </div>
  );
}
