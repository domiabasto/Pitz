import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { cerrarSesion } from "@/lib/sesion";

export function Logo({ grande = false }: { grande?: boolean }) {
  return (
    <span className={`font-black tracking-tight ${grande ? "text-5xl" : "text-2xl"}`}>
      <span className="text-white">PIT</span><span className="text-amarillo">Z</span>
    </span>
  );
}

export type Pestana = { a: string; texto: string };

export function Layout({ pestanas, children, subtitulo }: { pestanas: Pestana[]; children: ReactNode; subtitulo?: string }) {
  const [ubicacion] = useLocation();
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-[1000] bg-negro text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-baseline gap-2"><Logo />{subtitulo && <span className="text-sm text-white/60">{subtitulo}</span>}</Link>
          <button onClick={cerrarSesion} className="text-sm text-white/70 hover:text-white">Salir</button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-2">
          {pestanas.map((p) => {
            const activa = p.a === "/" ? ubicacion === "/" : ubicacion.startsWith(p.a);
            return (
              <Link key={p.a} href={p.a} className={`whitespace-nowrap border-b-4 px-3 py-2 text-sm font-semibold ${activa ? "border-amarillo text-white" : "border-transparent text-white/60 hover:text-white"}`}>
                {p.texto}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 p-4">{children}</main>
    </div>
  );
}

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return <p className="py-10 text-center text-gris">{texto}</p>;
}

export function Error({ mensaje }: { mensaje?: string }) {
  return mensaje ? <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{mensaje}</p> : null;
}
