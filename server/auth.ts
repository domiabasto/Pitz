import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import type { Rol } from "../drizzle/schema";
import { ENV } from "./env";

export type Sesion = { usuarioId: number; rol: Rol; refaccionariaId: number | null };

const clave = () => new TextEncoder().encode(ENV.jwtSecret);

export async function firmarSesion(s: Sesion): Promise<string> {
  return new SignJWT({ rol: s.rol, ref: s.refaccionariaId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(s.usuarioId))
    .setIssuedAt()
    .setExpirationTime("60d")
    .sign(clave());
}

export async function leerSesion(token: string | undefined | null): Promise<Sesion | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, clave(), { algorithms: ["HS256"] });
    const usuarioId = Number(payload.sub);
    const rol = payload.rol as Rol;
    if (!Number.isInteger(usuarioId) || !rol) return null;
    return { usuarioId, rol, refaccionariaId: typeof payload.ref === "number" ? payload.ref : null };
  } catch {
    return null;
  }
}

export const hashPassword = (p: string) => bcrypt.hash(p, 10);
export const verificarPassword = (p: string, hash: string) => bcrypt.compare(p, hash);

/** Teléfono a 10 dígitos (México): quita +52, 521, espacios y guiones. */
export function normalizarTelefono(t: string): string {
  const d = t.replace(/\D/g, "");
  if (d.length === 13 && d.startsWith("521")) return d.slice(3);
  if (d.length === 12 && d.startsWith("52")) return d.slice(2);
  return d;
}
