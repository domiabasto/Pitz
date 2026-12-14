import { useState } from "react";
import { ElegirUbicacion } from "@/components/ElegirUbicacion";
import { Cargando, Error } from "@/components/Layout";
import { trpc } from "@/lib/trpc";

const VACIO = { nombre: "", telefono: "", direccion: "", municipio: "", comisionPct: "0", sistemaErp: "", encargadoNombre: "", encargadoTelefono: "", encargadoPassword: "" };

export default function AdminRefaccionarias() {
  const utils = trpc.useUtils();
  const lista = trpc.admin.refaccionarias.useQuery();
  const [f, setF] = useState(VACIO);
  const [ubic, setUbic] = useState<{ lat: number; lng: number } | null>(null);
  const [abierto, setAbierto] = useState(false);
  const crear = trpc.admin.crearRefaccionaria.useMutation({ onSuccess: () => { setF(VACIO); setUbic(null); setAbierto(false); utils.admin.refaccionarias.invalidate(); } });
  const activar = trpc.admin.activarRefaccionaria.useMutation({ onSuccess: () => utils.admin.refaccionarias.invalidate() });
  const c = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  if (lista.isLoading) return <Cargando />;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black">Refaccionarias ({lista.data?.length ?? 0})</h1>
        <button className="btn-amarillo" onClick={() => setAbierto(!abierto)}>{abierto ? "Cerrar" : "Agregar"}</button>
      </div>
      {abierto && (
        <form className="tarjeta space-y-2" onSubmit={(e) => {
          e.preventDefault();
          if (!ubic) return;
          crear.mutate({ ...f, comisionPct: Number(f.comisionPct) || 0, municipio: f.municipio || undefined, sistemaErp: f.sistemaErp || undefined, latitud: ubic.lat, longitud: ubic.lng });
        }}>
          <div className="grid gap-2 sm:grid-cols-2">
            <div><label className="etiqueta">Nombre</label><input className="campo" value={f.nombre} onChange={c("nombre")} required /></div>
            <div><label className="etiqueta">Teléfono de la tienda</label><input className="campo" value={f.telefono} onChange={c("telefono")} required /></div>
            <div className="sm:col-span-2"><label className="etiqueta">Dirección</label><input className="campo" value={f.direccion} onChange={c("direccion")} required /></div>
            <div><label className="etiqueta">Municipio</label><input className="campo" value={f.municipio} onChange={c("municipio")} /></div>
            <div><label className="etiqueta">Sistema que usa (Aspel, Microsip…)</label><input className="campo" value={f.sistemaErp} onChange={c("sistemaErp")} /></div>
            <div><label className="etiqueta">Comisión Birlo %</label><input className="campo" inputMode="decimal" value={f.comisionPct} onChange={c("comisionPct")} /></div>
          </div>
          <ElegirUbicacion valor={ubic} onCambio={setUbic} />
          <p className="pt-2 font-semibold">Encargado (entra al panel de la tienda)</p>
          <div className="grid gap-2 sm:grid-cols-3">
            <input className="campo" placeholder="Nombre" value={f.encargadoNombre} onChange={c("encargadoNombre")} required />
            <input className="campo" placeholder="Teléfono" value={f.encargadoTelefono} onChange={c("encargadoTelefono")} required />
            <input className="campo" placeholder="Contraseña" value={f.encargadoPassword} onChange={c("encargadoPassword")} required minLength={6} />
          </div>
          <Error mensaje={crear.error?.message} />
          <button className="btn-amarillo w-full" disabled={crear.isPending || !ubic}>Guardar refaccionaria</button>
        </form>
      )}
      {lista.data?.map((t) => (
        <div key={t.id} className="tarjeta flex items-center justify-between gap-2">
          <div>
            <p className="font-semibold">{t.nombre} {!t.activa && <span className="text-xs text-red-700">(pausada)</span>}</p>
            <p className="text-sm text-gris">{t.direccion}</p>
            <p className="text-xs text-gris">Inventario: {t.fuenteInventario}{t.sistemaErp ? ` · ${t.sistemaErp}` : ""}{t.ultimoCorteInventario ? ` · corte ${new Date(t.ultimoCorteInventario).toLocaleString("es-MX")}` : ""} · comisión {t.comisionPct}%</p>
          </div>
          <button className="btn-borde text-sm" onClick={() => activar.mutate({ id: t.id, activa: !t.activa })}>{t.activa ? "Pausar" : "Activar"}</button>
        </div>
      ))}
    </div>
  );
}
