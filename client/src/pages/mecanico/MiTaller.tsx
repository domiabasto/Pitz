import { useEffect, useState } from "react";
import { ElegirUbicacion } from "@/components/ElegirUbicacion";
import { Cargando, Error } from "@/components/Layout";
import { trpc } from "@/lib/trpc";

export default function MiTaller() {
  const utils = trpc.useUtils();
  const yo = trpc.auth.yo.useQuery();
  const [f, setF] = useState({ nombreTaller: "", direccion: "" });
  const [ubic, setUbic] = useState<{ lat: number; lng: number } | null>(null);
  const guardar = trpc.auth.actualizarTaller.useMutation({ onSuccess: () => utils.auth.yo.invalidate() });

  useEffect(() => {
    if (!yo.data) return;
    setF({ nombreTaller: yo.data.nombreTaller ?? "", direccion: yo.data.direccion ?? "" });
    if (yo.data.latitud != null && yo.data.longitud != null) setUbic({ lat: yo.data.latitud, lng: yo.data.longitud });
  }, [yo.data]);

  if (yo.isLoading) return <Cargando />;
  return (
    <form className="tarjeta mx-auto max-w-lg space-y-3" onSubmit={(e) => { e.preventDefault(); if (ubic) guardar.mutate({ ...f, latitud: ubic.lat, longitud: ubic.lng }); }}>
      <h1 className="text-xl font-black">Mi taller</h1>
      <p className="text-sm text-gris">{yo.data?.nombre} · {yo.data?.telefono}</p>
      <div><label className="etiqueta">Nombre del taller</label><input className="campo" value={f.nombreTaller} onChange={(e) => setF({ ...f, nombreTaller: e.target.value })} /></div>
      <div><label className="etiqueta">Dirección</label><input className="campo" value={f.direccion} onChange={(e) => setF({ ...f, direccion: e.target.value })} /></div>
      <ElegirUbicacion valor={ubic} onCambio={setUbic} />
      <Error mensaje={guardar.error?.message} />
      {guardar.isSuccess && <p className="text-sm text-green-700">Guardado.</p>}
      <button className="btn-amarillo w-full" disabled={guardar.isPending || !ubic}>Guardar</button>
    </form>
  );
}
