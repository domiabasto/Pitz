import { useEffect, useRef, useState } from "react";
import { pesos } from "@shared/dinero";
import { Cargando, Error } from "@/components/Layout";
import { trpc } from "@/lib/trpc";

/** Sonido corto cuando llega una solicitud nueva (sin archivos de audio). */
function pitido() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    o.frequency.value = 880;
    o.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.2);
  } catch { /* el navegador puede bloquearlo hasta que toquen la pantalla */ }
}

function FormCotizar({ id, cantidad, onListo }: { id: number; cantidad: number; onListo: () => void }) {
  const [f, setF] = useState({ precio: "", marca: "", parte: "", minutos: "10", notas: "" });
  const cotizar = trpc.tienda.cotizar.useMutation({ onSuccess: onListo });
  const c = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="mt-3 space-y-2 border-t pt-3" onSubmit={(e) => {
      e.preventDefault();
      cotizar.mutate({ solicitudId: id, precioUnitario: Number(f.precio), marcaPieza: f.marca || undefined, numeroParte: f.parte || undefined, minutosPreparacion: Number(f.minutos) || 10, notas: f.notas || undefined });
    }}>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="etiqueta">Precio por pieza</label><input className="campo" inputMode="decimal" value={f.precio} onChange={c("precio")} required /></div>
        <div><label className="etiqueta">Marca de la pieza</label><input className="campo" value={f.marca} onChange={c("marca")} placeholder="Fritec, Bosch…" /></div>
        <div><label className="etiqueta">No. de parte</label><input className="campo" value={f.parte} onChange={c("parte")} /></div>
        <div><label className="etiqueta">Lista en (min)</label><input className="campo" inputMode="numeric" value={f.minutos} onChange={c("minutos")} /></div>
      </div>
      <input className="campo" value={f.notas} onChange={c("notas")} placeholder="Notas (opcional)" />
      {cantidad > 1 && f.precio && <p className="text-sm text-gris">Total por {cantidad} piezas: {pesos(Number(f.precio) * cantidad)}</p>}
      <Error mensaje={cotizar.error?.message} />
      <button className="btn-amarillo w-full" disabled={cotizar.isPending}>Mandar cotización</button>
    </form>
  );
}

export default function TiendaSolicitudes() {
  const utils = trpc.useUtils();
  const q = trpc.tienda.solicitudesAbiertas.useQuery(undefined, { refetchInterval: 10000 });
  const mias = trpc.tienda.misCotizaciones.useQuery(undefined, { refetchInterval: 30000 });
  const [abierta, setAbierta] = useState<number | null>(null);
  const vistas = useRef<Set<number> | null>(null);

  useEffect(() => {
    if (!q.data) return;
    const ids = new Set(q.data.map((s) => s.id));
    if (vistas.current && [...ids].some((i) => !vistas.current!.has(i))) pitido();
    vistas.current = ids;
  }, [q.data]);

  if (q.isLoading) return <Cargando />;
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black">Solicitudes de mecánicos cerca</h1>
      {!q.data?.length && <p className="tarjeta text-center text-gris">No hay solicitudes abiertas. Esta pantalla se actualiza sola y suena cuando llega una.</p>}
      {q.data?.map((s) => (
        <div key={s.id} className="tarjeta">
          <div className="flex justify-between gap-2">
            <div>
              <p className="text-sm text-gris">{s.vehiculoMarca} {s.vehiculoModelo} {s.vehiculoAnio}{s.vehiculoMotor ? ` · ${s.vehiculoMotor}` : ""}</p>
              <p className="text-lg font-bold leading-tight">{s.cantidad > 1 ? `${s.cantidad} × ` : ""}{s.pieza}</p>
              {s.numeroParte && <p className="text-sm">No. de parte: {s.numeroParte}</p>}
              {s.notas && <p className="text-sm text-gris">{s.notas}</p>}
              <p className="mt-1 text-xs text-gris">{s.taller} · a {s.distanciaKm} km · {s.cotizaciones} cotizacion{s.cotizaciones === 1 ? "" : "es"} · cierra {new Date(s.expiraAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}</p>
            </div>
            {abierta !== s.id && <button className="btn-amarillo h-fit" onClick={() => setAbierta(s.id)}>Cotizar</button>}
          </div>
          {abierta === s.id && <FormCotizar id={s.id} cantidad={s.cantidad} onListo={() => { setAbierta(null); utils.tienda.invalidate(); }} />}
        </div>
      ))}

      {!!mias.data?.length && (
        <div className="space-y-2">
          <h2 className="font-bold">Mis cotizaciones recientes</h2>
          {mias.data.map(({ c, s }) => (
            <div key={c.id} className="tarjeta flex justify-between text-sm">
              <span>{s.pieza} · {s.vehiculoMarca} {s.vehiculoModelo} {s.vehiculoAnio}</span>
              <span className="font-semibold">{pesos(c.precioUnitario)} · {c.estado === "aceptada" ? "✅ La eligieron" : c.estado === "descartada" ? "Eligieron otra" : "Enviada"}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
