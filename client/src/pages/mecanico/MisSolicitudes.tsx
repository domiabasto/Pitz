import { Link } from "wouter";
import { Cargando } from "@/components/Layout";
import { trpc } from "@/lib/trpc";

const ESTADO: Record<string, string> = { abierta: "Recibiendo cotizaciones", elegida: "Pedida", cancelada: "Cancelada", expirada: "Cerrada" };

export default function MisSolicitudes() {
  const q = trpc.solicitudes.mias.useQuery(undefined, { refetchInterval: 15000 });
  if (q.isLoading) return <Cargando />;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black">Cotizaciones</h1>
        <Link href="/solicitudes/nueva" className="btn-amarillo">Nueva</Link>
      </div>
      {!q.data?.length && <p className="tarjeta text-center text-gris">Aún no pides cotizaciones.</p>}
      {q.data?.map((s) => (
        <Link key={s.id} href={`/solicitudes/${s.id}`} className="tarjeta block">
          <div className="flex justify-between gap-2">
            <div>
              <p className="font-semibold">{s.pieza}</p>
              <p className="text-sm text-gris">{s.vehiculoMarca} {s.vehiculoModelo} {s.vehiculoAnio}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-black">{s.cotizaciones}</p>
              <p className="text-xs text-gris">{ESTADO[s.estado]}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
