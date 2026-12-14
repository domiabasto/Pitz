/** Crea (o reactiva) una cuenta admin. Uso: pnpm crear-admin "Nombre" 8112345678 "contraseña" */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { usuarios } from "../drizzle/schema";
import { hashPassword, normalizarTelefono } from "../server/auth";
import { getDb } from "../server/db";

const [nombre, tel, password] = process.argv.slice(2);
if (!nombre || !tel || !password || password.length < 8) {
  console.error('Uso: pnpm crear-admin "Nombre" 8112345678 "contraseña de 8+ caracteres"');
  process.exit(1);
}
const db = getDb();
const telefono = normalizarTelefono(tel);
const [existe] = await db.select().from(usuarios).where(eq(usuarios.telefono, telefono)).limit(1);
if (existe) {
  await db.update(usuarios).set({ rol: "admin", activo: true, passwordHash: await hashPassword(password) }).where(eq(usuarios.id, existe.id));
} else {
  await db.insert(usuarios).values({ rol: "admin", nombre, telefono, passwordHash: await hashPassword(password) });
}
console.log(`Admin listo: ${telefono}`);
process.exit(0);
