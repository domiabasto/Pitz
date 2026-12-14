import { useState } from "react";
import { ElegirUbicacion } from "@/components/ElegirUbicacion";
import { Error, Logo } from "@/components/Layout";
import { guardarToken } from "@/lib/sesion";
import { trpc } from "@/lib/trpc";

export default function Entrar({ error }: { error?: string }) {
  const [modo, setModo] = useState<"entrar" | "registro">("entrar");
  const [f, setF] = useState({ nombre: "", telefono: "", password: "", nombreTaller: "", direccion: "" });
  const [ubic, setUbic] = useState<{ lat: number; lng: number } | null>(null);
  const listo = (r: { token: string }) => { guardarToken(r.token); location.href = "/"; };
  const entrar = trpc.auth.iniciarSesion.useMutation({ onSuccess: listo });
  const registrar = trpc.auth.registrarMecanico.useMutation({ onSuccess: listo });
  const cambiar = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (modo === "entrar") entrar.mutate({ telefono: f.telefono, password: f.password });
    else if (ubic) registrar.mutate({ ...f, latitud: ubic.lat, longitud: ubic.lng });
  };
  const demo = trpc.auth.demo.useQuery(undefined, { staleTime: Infinity, retry: false }).data;
  const err = entrar.error?.message ?? registrar.error?.message ?? error;

  return (
    <div className="min-h-full bg-negro">
      <div className="mx-auto max-w-md px-4 py-10">
        <div className="mb-8 text-center">
          <Logo grande />
          <p className="mt-2 text-white/70">Todas las refaccionarias de Nuevo León en una app. La pieza en tu taller en menos de una hora.</p>
        </div>
        <form onSubmit={enviar} className="tarjeta space-y-3">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-humo p-1">
            {(["entrar", "registro"] as const).map((m) => (
              <button type="button" key={m} onClick={() => setModo(m)} className={`rounded-lg py-2 text-sm font-semibold ${modo === m ? "bg-negro text-white" : "text-gris"}`}>
                {m === "entrar" ? "Entrar" : "Soy mecánico, crear cuenta"}
              </button>
            ))}
          </div>
          {modo === "registro" && (
            <>
              <div><label className="etiqueta">Tu nombre</label><input className="campo" value={f.nombre} onChange={cambiar("nombre")} required /></div>
              <div><label className="etiqueta">Nombre del taller</label><input className="campo" value={f.nombreTaller} onChange={cambiar("nombreTaller")} required /></div>
            </>
          )}
          <div><label className="etiqueta">Teléfono (10 dígitos)</label><input className="campo" inputMode="tel" value={f.telefono} onChange={cambiar("telefono")} required /></div>
          <div><label className="etiqueta">Contraseña</label><input className="campo" type="password" value={f.password} onChange={cambiar("password")} required minLength={modo === "registro" ? 6 : 1} /></div>
          {modo === "registro" && (
            <>
              <div><label className="etiqueta">Dirección del taller</label><input className="campo" value={f.direccion} onChange={cambiar("direccion")} placeholder="Calle, número, colonia, municipio" required /></div>
              <ElegirUbicacion valor={ubic} onCambio={setUbic} />
            </>
          )}
          <Error mensaje={err} />
          <button className="btn-amarillo w-full" disabled={entrar.isPending || registrar.isPending || (modo === "registro" && !ubic)}>
            {modo === "entrar" ? "Entrar" : "Crear cuenta"}
          </button>
          {modo === "entrar" && demo?.activo && (
            <div className="rounded-xl border border-amarillo/60 bg-amarillo/10 p-3 text-sm">
              <p className="font-semibold">Vista previa · datos de prueba</p>
              <p className="mt-1 text-xs text-gris">Entra con una cuenta demo{demo.envioSimulado ? "; el repartidor es simulado" : ""}.</p>
              <div className="mt-2 grid grid-cols-3 gap-1">
                {demo.cuentas.map((c) => (
                  <button type="button" key={c.telefono} className="rounded-lg bg-negro py-2 text-xs font-semibold text-white disabled:opacity-50"
                    disabled={entrar.isPending} onClick={() => entrar.mutate({ telefono: c.telefono, password: demo.password })}>
                    {c.etiqueta}
                  </button>
                ))}
              </div>
            </div>
          )}
          {modo === "entrar" && <p className="text-center text-xs text-gris">¿Eres refaccionaria? Pide tu acceso al equipo de Pitz.</p>}
        </form>
      </div>
    </div>
  );
}
