import { Link } from "wouter";
import { pesos } from "@shared/dinero";
import { EstadoPedido } from "@/components/EstadoPedido";
import { Cargando } from "@/components/Layout";
import { trpc } from "@/lib/trpc";

export default function MisPedidos() {
  const q = trpc.pedidos.mios.useQuery(undefined, { refetchInterval: 15000 });
  if (q.isLoading) return <Cargando />;
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-black">Mis pedidos</h1>
      {!q.data?.length && <p className="tarjeta text-center text-gris">Aún no tienes pedidos.</p>}
      {q.data?.map(({ p, tienda }) => (
        <Link key={p.id} href={`/pedidos/${p.id}`} className="tarjeta block">
          <div className="flex justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-gris">{p.codigo} · {tienda}</p>
              <p className="truncate font-semibold">{p.descripcion}</p>
              <EstadoPedido estado={p.estado} />
            </div>
            <p className="shrink-0 text-lg font-black">{pesos(p.total)}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
