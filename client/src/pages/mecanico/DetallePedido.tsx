import { Phone } from "lucide-react";
import { useMemo } from "react";
import { pesos } from "@shared/dinero";
import { ETIQUETA_DOMIRIDER } from "@shared/estados";
import { EstadoPedido } from "@/components/EstadoPedido";
import { Cargando, Error } from "@/components/Layout";
import { Mapa, type PinMapa } from "@/components/Mapa";
import { trpc } from "@/lib/trpc";

export default function DetallePedido({ id }: { id: number }) {
  const utils = trpc.useUtils();
  const q = trpc.pedidos.detalle.useQuery({ id }, {
    refetchInterval: (c) => (["entregado", "cancelado"].includes(c.state.data?.pedido.estado ?? "") ? false : 10000),
  });
  const cancelar = trpc.pedidos.cancelar.useMutation({ onSuccess: () => utils.pedidos.detalle.invalidate({ id }) });

  const pines = useMemo<PinMapa[]>(() => {
    if (!q.data) return [];
    const ps: PinMapa[] = [{ id: "tienda", lat: q.data.tienda.lat, lng: q.data.tienda.lng, etiqueta: q.data.tienda.nombre }];
    if (q.data.repartidor) ps.push({ id: "rider", lat: q.data.repartidor.lat, lng: q.data.repartidor.lng, etiqueta: "🛵 Repartidor", mejor: true });
    return ps;
  }, [q.data]);

  if (q.isLoading) return <Cargando />;
  if (q.error || !q.data) return <Error mensaje={q.error?.message} />;
  const { pedido: p, tienda } = q.data;
  const destino = { lat: Number(p.destinoLatitud), lng: Number(p.destinoLongitud) };

  return (
    <div className="space-y-4">
      <div className="tarjeta space-y-1">
        <p className="text-xs font-bold text-gris">{p.codigo}</p>
        <h1 className="text-xl font-black leading-tight">{p.cantidad > 1 ? `${p.cantidad} × ` : ""}{p.descripcion}</h1>
        <EstadoPedido estado={p.estado} />
        {p.tipoEntrega === "envio" && p.domiriderEstado && p.estado !== "entregado" && (
          <p className="text-sm">{ETIQUETA_DOMIRIDER[p.domiriderEstado] ?? p.domiriderEstado}
            {p.llegadaEstimada && ` · llega aprox. ${new Date(p.llegadaEstimada).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}`}</p>
        )}
        {p.motivoCancelacion && <p className="text-sm text-red-700">{p.motivoCancelacion}</p>}
      </div>

      {p.tipoEntrega === "envio" ? <Mapa centro={destino} pines={pines} alto="h-64" /> : <Mapa centro={{ lat: tienda.lat, lng: tienda.lng }} marcarCentro={false} pines={pines} alto="h-56" />}

      <div className="tarjeta space-y-2 text-sm">
        <p><b>{tienda.nombre}</b> · {tienda.direccion}</p>
        <a href={`tel:${tienda.telefono}`} className="inline-flex items-center gap-1 font-semibold underline decoration-amarillo decoration-2"><Phone size={14} /> Llamar a la tienda</a>
        {p.repartidorNombre && (
          <p>Repartidor: <b>{p.repartidorNombre}</b>{p.repartidorTelefono && <> · <a href={`tel:${p.repartidorTelefono}`} className="underline">{p.repartidorTelefono}</a></>}</p>
        )}
        <dl className="space-y-1 border-t pt-2">
          <div className="flex justify-between"><dt>Pieza</dt><dd>{pesos(p.subtotal)}</dd></div>
          {p.tipoEntrega === "envio" && <div className="flex justify-between"><dt>Envío DomiRider</dt><dd>{pesos(p.envio)}</dd></div>}
          <div className="flex justify-between text-base font-black"><dt>Total en efectivo</dt><dd>{pesos(p.total)}</dd></div>
        </dl>
        <p className="text-xs text-gris">{p.tipoEntrega === "envio" ? "Pagas al repartidor al recibir." : "Pagas en el mostrador al recoger."}</p>
      </div>

      {["por_confirmar", "preparando", "listo_recoger"].includes(p.estado) && (
        <>
          <button className="btn-borde w-full" disabled={cancelar.isPending} onClick={() => cancelar.mutate({ id })}>Cancelar pedido</button>
          <Error mensaje={cancelar.error?.message} />
        </>
      )}
    </div>
  );
}
