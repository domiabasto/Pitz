import { useState } from "react";
import { useLocation } from "wouter";
import type { Entrega, Resultado } from "@shared/ranking";
import { ConfirmarPedido } from "@/components/ConfirmarPedido";
import { Cargando, Error } from "@/components/Layout";
import { Resultados } from "@/components/Resultados";
import { trpc } from "@/lib/trpc";

export default function DetalleSolicitud({ id }: { id: number }) {
  const [, ir] = useLocation();
  const [elegido, setElegido] = useState<{ r: Resultado & { cotizacionId: number }; entrega: Entrega } | null>(null);
  const q = trpc.solicitudes.detalle.useQuery({ id }, { refetchInterval: (c) => (c.state.data?.solicitud.estado === "abierta" ? 8000 : false) });
  const aceptar = trpc.pedidos.aceptarCotizacion.useMutation({ onSuccess: (p) => ir(`/pedidos/${p.id}`) });
  const utils = trpc.useUtils();
  const cancelar = trpc.solicitudes.cancelar.useMutation({ onSuccess: () => utils.solicitudes.detalle.invalidate({ id }) });

  if (q.isLoading) return <Cargando />;
  if (q.error || !q.data) return <Error mensaje={q.error?.message} />;
  const { solicitud: s, taller, resultados } = q.data;
  const abierta = s.estado === "abierta";

  return (
    <div className="space-y-4">
      <div className="tarjeta">
        <p className="text-sm text-gris">{s.vehiculoMarca} {s.vehiculoModelo} {s.vehiculoAnio}{s.vehiculoMotor ? ` · ${s.vehiculoMotor}` : ""}</p>
        <h1 className="text-xl font-black">{s.cantidad > 1 ? `${s.cantidad} × ` : ""}{s.pieza}</h1>
        <p className="mt-1 text-sm">
          {abierta ? <>Esperando cotizaciones… <span className="text-gris">({resultados.length} hasta ahora, se cierra {new Date(s.expiraAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })})</span></>
            : s.estado === "elegida" ? "Ya elegiste una cotización." : s.estado === "expirada" ? "Se cerró el tiempo para cotizar. Aún puedes elegir una de las que llegaron." : "Cancelada."}
        </p>
        {abierta && <button onClick={() => cancelar.mutate({ id })} className="mt-2 text-sm text-gris underline">Cancelar solicitud</button>}
      </div>
      {resultados.length > 0 ? (
        <Resultados
          taller={taller}
          resultados={resultados}
          etiquetaAccion={s.estado === "abierta" || s.estado === "expirada" ? "Elegir" : "—"}
          ocupado={!(s.estado === "abierta" || s.estado === "expirada")}
          accion={(r, entrega) => setElegido({ r, entrega })}
        />
      ) : (
        abierta && <Cargando texto="Las refaccionarias cercanas están revisando tu pieza…" />
      )}
      {elegido && (
        <ConfirmarPedido
          r={elegido.r}
          entrega={elegido.entrega}
          ocupado={aceptar.isPending}
          error={aceptar.error?.message}
          onCerrar={() => { setElegido(null); aceptar.reset(); }}
          onConfirmar={() => aceptar.mutate({ cotizacionId: elegido.r.cotizacionId, entrega: elegido.entrega })}
        />
      )}
    </div>
  );
}
