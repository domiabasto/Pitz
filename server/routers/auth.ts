import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { refaccionarias, usuarios } from "../../drizzle/schema";
import { coordenadaValida } from "../../shared/geo";
import { firmarSesion, hashPassword, normalizarTelefono, verificarPassword } from "../auth";
import { CUENTAS_DEMO, PASSWORD_DEMO } from "../../shared/demo";
import { getDb } from "../db";
import { ENV } from "../env";
import { conSesion, mecanico, publico, router } from "../trpc";

const telefono = z.string().transform(normalizarTelefono).refine((t) => /^\d{10}$/.test(t), "Escribe un teléfono de 10 dígitos.");
const ubicacion = z.object({
  direccion: z.string().trim().min(5, "Escribe la dirección del taller.").max(255),
  latitud: z.number(),
  longitud: z.number(),
}).refine((u) => coordenadaValida(u.latitud, u.longitud), "Marca la ubicación del taller.");

export const authRouter = router({
  /** En la vista previa pública (MODO_DEMO=1) la pantalla de entrar ofrece las cuentas demo. */
  demo: publico.query(() => (ENV.modoDemo
    ? { activo: true as const, password: PASSWORD_DEMO, cuentas: Object.values(CUENTAS_DEMO), envioSimulado: ENV.domiriderSimulado }
    : { activo: false as const })),

  registrarMecanico: publico
    .input(z.object({
      nombre: z.string().trim().min(2).max(120),
      telefono,
      password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres.").max(100),
      nombreTaller: z.string().trim().min(2).max(120),
    }).and(ubicacion))
    .mutation(async ({ input }) => {
      const db = getDb();
      const [existe] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.telefono, input.telefono)).limit(1);
      if (existe) throw new TRPCError({ code: "CONFLICT", message: "Ya hay una cuenta con ese teléfono. Inicia sesión." });
      const [r] = await db.insert(usuarios).values({
        rol: "mecanico",
        nombre: input.nombre,
        telefono: input.telefono,
        passwordHash: await hashPassword(input.password),
        nombreTaller: input.nombreTaller,
        direccion: input.direccion,
        latitud: String(input.latitud),
        longitud: String(input.longitud),
      });
      const token = await firmarSesion({ usuarioId: r.insertId, rol: "mecanico", refaccionariaId: null });
      return { token, rol: "mecanico" as const };
    }),

  iniciarSesion: publico
    .input(z.object({ telefono, password: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const [u] = await db.select().from(usuarios).where(eq(usuarios.telefono, input.telefono)).limit(1);
      if (!u || !u.activo || !(await verificarPassword(input.password, u.passwordHash))) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Teléfono o contraseña incorrectos." });
      }
      const token = await firmarSesion({ usuarioId: u.id, rol: u.rol, refaccionariaId: u.refaccionariaId ?? null });
      return { token, rol: u.rol };
    }),

  yo: conSesion.query(async ({ ctx }) => {
    const db = getDb();
    const [u] = await db.select().from(usuarios).where(eq(usuarios.id, ctx.sesion.usuarioId)).limit(1);
    if (!u || !u.activo) throw new TRPCError({ code: "UNAUTHORIZED", message: "Tu sesión ya no es válida." });
    let tienda: { id: number; nombre: string } | null = null;
    if (u.refaccionariaId) {
      const [t] = await db.select({ id: refaccionarias.id, nombre: refaccionarias.nombre }).from(refaccionarias).where(eq(refaccionarias.id, u.refaccionariaId)).limit(1);
      tienda = t ?? null;
    }
    return {
      id: u.id,
      rol: u.rol,
      nombre: u.nombre,
      telefono: u.telefono,
      nombreTaller: u.nombreTaller,
      direccion: u.direccion,
      latitud: u.latitud == null ? null : Number(u.latitud),
      longitud: u.longitud == null ? null : Number(u.longitud),
      tienda,
    };
  }),

  actualizarTaller: mecanico
    .input(z.object({ nombreTaller: z.string().trim().min(2).max(120) }).and(ubicacion))
    .mutation(async ({ ctx, input }) => {
      await getDb().update(usuarios).set({
        nombreTaller: input.nombreTaller,
        direccion: input.direccion,
        latitud: String(input.latitud),
        longitud: String(input.longitud),
      }).where(eq(usuarios.id, ctx.sesion.usuarioId));
      return { ok: true };
    }),
});
