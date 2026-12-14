import { pesos } from "@shared/dinero";
import { EstadoPedido } from "@/components/EstadoPedido";
import { Cargando } from "@/components/Layout";
import { trpc } from "@/lib/trpc";

export default function AdminPedidos() {
  const q = trpc.admin.pedidos.useQuery(undefined, { refetchInterval: 15000 });
  if (q.isLoading) return <Cargando />;
  return (
    <div className="space-y-2">
      <h1 className="text-xl font-black">Pedidos</h1>
      {q.data?.map(({ p, tienda }) => (
        <div key={p.id} className="tarjeta flex justify-between gap-2 text-sm">
          <div className="min-w-0">
            <p className="text-xs font-bold text-gris">{p.codigo} · {tienda} · {new Date(p.createdAt).toLocaleString("es-MX")}</p>
            <p className="truncate font-semibold">{p.cantidad} × {p.descripcion}</p>
            <EstadoPedido estado={p.estado} /> {p.domiriderCodigo && <span className="text-xs text-gris">DomiRider {p.domiriderCodigo}</span>}
          </div>
          <p className="shrink-0 font-black">{pesos(p.total)}</p>
        </div>
      ))}
    </div>
  );
}
