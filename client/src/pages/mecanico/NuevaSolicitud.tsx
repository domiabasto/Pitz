import { useState } from "react";
import { useLocation, useSearch } from "wouter";
import { Error } from "@/components/Layout";
import { trpc } from "@/lib/trpc";

export default function NuevaSolicitud() {
  const params = new URLSearchParams(useSearch());
  const [, ir] = useLocation();
  const [f, setF] = useState({
    vehiculoMarca: "", vehiculoModelo: "", vehiculoAnio: "", vehiculoMotor: "",
    pieza: params.get("pieza") ?? "", numeroParte: "", cantidad: "1", notas: "",
  });
  const crear = trpc.solicitudes.crear.useMutation({ onSuccess: (r) => ir(`/solicitudes/${r.id}`) });
  const c = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <form
      className="tarjeta mx-auto max-w-lg space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        crear.mutate({
          vehiculoMarca: f.vehiculoMarca, vehiculoModelo: f.vehiculoModelo, vehiculoAnio: Number(f.vehiculoAnio),
          vehiculoMotor: f.vehiculoMotor || undefined, pieza: f.pieza, numeroParte: f.numeroParte || undefined,
          cantidad: Number(f.cantidad) || 1, notas: f.notas || undefined,
        });
      }}
    >
      <h1 className="text-xl font-black">Pedir cotización</h1>
      <p className="text-sm text-gris">Les llega a las refaccionarias cerca de tu taller y te contestan con precio y marca.</p>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="etiqueta">Marca del auto</label><input className="campo" value={f.vehiculoMarca} onChange={c("vehiculoMarca")} placeholder="Nissan" required /></div>
        <div><label className="etiqueta">Modelo</label><input className="campo" value={f.vehiculoModelo} onChange={c("vehiculoModelo")} placeholder="Tsuru" required /></div>
        <div><label className="etiqueta">Año</label><input className="campo" inputMode="numeric" value={f.vehiculoAnio} onChange={c("vehiculoAnio")} placeholder="2015" required /></div>
        <div><label className="etiqueta">Motor (opcional)</label><input className="campo" value={f.vehiculoMotor} onChange={c("vehiculoMotor")} placeholder="1.6 L" /></div>
      </div>
      <div><label className="etiqueta">Pieza</label><input className="campo" value={f.pieza} onChange={c("pieza")} placeholder="Balatas delanteras" required /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="etiqueta">Número de parte (opcional)</label><input className="campo" value={f.numeroParte} onChange={c("numeroParte")} /></div>
        <div><label className="etiqueta">Cantidad</label><input className="campo" inputMode="numeric" value={f.cantidad} onChange={c("cantidad")} /></div>
      </div>
      <div><label className="etiqueta">Notas (opcional)</label><textarea className="campo" rows={2} value={f.notas} onChange={c("notas")} placeholder="Lado del conductor, con sensor, etc." /></div>
      <Error mensaje={crear.error?.message} />
      <button className="btn-amarillo w-full" disabled={crear.isPending}>Mandar a refaccionarias</button>
    </form>
  );
}
