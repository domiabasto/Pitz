import { initTRPC, TRPCError } from "@trpc/server";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import superjson from "superjson";
import type { Rol } from "../drizzle/schema";
import { leerSesion, type Sesion } from "./auth";

export async function crearContexto({ req }: CreateExpressContextOptions) {
  const h = req.headers.authorization;
  const token = h?.startsWith("Bearer ") ? h.slice(7) : null;
  return { sesion: await leerSesion(token) };
}
export type Contexto = Awaited<ReturnType<typeof crearContexto>>;

const t = initTRPC.context<Contexto>().create({ transformer: superjson });

export const router = t.router;
export const publico = t.procedure;

export const conSesion = t.procedure.use(({ ctx, next }) => {
  if (!ctx.sesion) throw new TRPCError({ code: "UNAUTHORIZED", message: "Inicia sesión." });
  return next({ ctx: { sesion: ctx.sesion as Sesion } });
});

export function soloRol(...roles: Rol[]) {
  return conSesion.use(({ ctx, next }) => {
    if (!roles.includes(ctx.sesion.rol)) throw new TRPCError({ code: "FORBIDDEN", message: "No tienes permiso para esto." });
    return next();
  });
}

export const mecanico = soloRol("mecanico");
export const admin = soloRol("admin");
export const tienda = soloRol("refaccionaria").use(({ ctx, next }) => {
  if (!ctx.sesion.refaccionariaId) throw new TRPCError({ code: "FORBIDDEN", message: "Tu cuenta no está ligada a una refaccionaria." });
  return next({ ctx: { refaccionariaId: ctx.sesion.refaccionariaId } });
});
