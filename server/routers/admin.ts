/** Admin de Birlo: alta de refaccionarias y su personal, y vista de pedidos. */
import { TRPCError } from "@trpc/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { pedidos, refaccionarias, usuarios } from "../../drizzle/schema";
import { coordenadaValida } from "../../shared/geo";
import { hashPassword, normalizarTelefono } from "../auth";
import { getDb } from "../db";
import { admin, router } from "../trpc";

const telefono = z.string().transform(normalizarTelefono).refine((t) => /^\d{10}$/.test(t), "Teléfono de 10 dígitos.");

export const adminRouter = router({
  refaccionarias: admin.query(() => getDb().select().from(refaccionarias).orderBy(refaccionarias.nombre)),

  crearRefaccionaria: admin
    .input(z.object({
      nombre: z.string().trim().min(2).max(120),
      telefono,
      direccion: z.string().trim().min(5).max(255),
      municipio: z.string().trim().max(80).optional(),
      latitud: z.number(),
      longitud: z.number(),
      comisionPct: z.number().min(0).max(50).default(0),
      sistemaErp: z.string().trim().max(60).optional(),
      // Primer usuario (encargado de mostrador)
      encargadoNombre: z.string().trim().min(2).max(120),
      encargadoTelefono: telefono,
      encargadoPassword: z.string().min(6).max(100),
    }).refine((d) => coordenadaValida(d.latitud, d.longitud), "Ubicación inválida."))
    .mutation(async ({ input }) => {
      const db = getDb();
      const [dup] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.telefono, input.encargadoTelefono)).limit(1);
      if (dup) throw new TRPCError({ code: "CONFLICT", message: "Ya existe una cuenta con el teléfono del encargado." });
      const [r] = await db.insert(refaccionarias).values({
        nombre: input.nombre,
        telefono: input.telefono,
        direccion: input.direccion,
        municipio: input.municipio || null,
        latitud: String(input.latitud),
        longitud: String(input.longitud),
        comisionPct: input.comisionPct.toFixed(2),
        sistemaErp: input.sistemaErp || null,
      });
      await db.insert(usuarios).values({
        rol: "refaccionaria",
        nombre: input.encargadoNombre,
        telefono: input.encargadoTelefono,
        passwordHash: await hashPassword(input.encargadoPassword),
        refaccionariaId: r.insertId,
      });
      return { id: r.insertId };
    }),

  activarRefaccionaria: admin
    .input(z.object({ id: z.number().int(), activa: z.boolean() }))
    .mutation(async ({ input }) => {
      await getDb().update(refaccionarias).set({ activa: input.activa }).where(eq(refaccionarias.id, input.id));
      return { ok: true };
    }),

  pedidos: admin.query(() =>
    getDb().select({ p: pedidos, tienda: refaccionarias.nombre }).from(pedidos)
      .innerJoin(refaccionarias, eq(refaccionarias.id, pedidos.refaccionariaId))
      .orderBy(desc(pedidos.createdAt)).limit(200)),
});
