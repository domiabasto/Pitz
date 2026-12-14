/**
 * Datos DEMO para la vista previa pública. Sólo corre con MODO_DEMO=1 y si todavía no existe la cuenta demo
 * (se puede correr en cada arranque sin duplicar nada). Nunca correr contra la base de producción real.
 * Uso: MODO_DEMO=1 pnpm sembrar-demo
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { inventario, refaccionarias, usuarios } from "../drizzle/schema";
import { hashPassword } from "../server/auth";
import { getDb } from "../server/db";
import { textoBusquedaDe } from "../shared/inventario-csv";
import { CUENTAS_DEMO, PASSWORD_DEMO } from "../shared/demo";

if (process.env.MODO_DEMO !== "1") {
  console.log("[demo] MODO_DEMO no está activo: no se siembran datos.");
  process.exit(0);
}

const db = getDb();
const [ya] = await db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.telefono, CUENTAS_DEMO.mecanico.telefono)).limit(1);
if (ya) {
  console.log("[demo] Los datos demo ya existen.");
  process.exit(0);
}

const hash = await hashPassword(PASSWORD_DEMO);

await db.insert(usuarios).values([
  { rol: "admin", nombre: CUENTAS_DEMO.admin.nombre, telefono: CUENTAS_DEMO.admin.telefono, passwordHash: hash },
  {
    rol: "mecanico", nombre: CUENTAS_DEMO.mecanico.nombre, telefono: CUENTAS_DEMO.mecanico.telefono, passwordHash: hash,
    nombreTaller: "Taller Demo Mitras", direccion: "Av. Simón Bolívar 1200, Mitras Centro, Monterrey",
    latitud: "25.6930000", longitud: "-100.3480000",
  },
]);

const TIENDAS = [
  { nombre: "Refaccionaria Centro (demo)", municipio: "Monterrey", direccion: "Av. Juárez 800, Centro, Monterrey", lat: 25.676, lng: -100.315, factor: 1.0 },
  { nombre: "Autopartes San Nicolás (demo)", municipio: "San Nicolás", direccion: "Av. Universidad 1500, San Nicolás", lat: 25.744, lng: -100.29, factor: 0.93 },
  { nombre: "Refacciones Guadalupe (demo)", municipio: "Guadalupe", direccion: "Av. Benito Juárez 2300, Guadalupe", lat: 25.677, lng: -100.256, factor: 0.97 },
  { nombre: "Partes San Pedro (demo)", municipio: "San Pedro", direccion: "Av. Vasconcelos 300, San Pedro", lat: 25.657, lng: -100.402, factor: 1.12 },
];

// sku, descripción, marca, número de parte, aplicaciones, precio base
const ARTICULOS: [string, string, string, string, string, number][] = [
  ["BAL-TSU-D", "Balatas delanteras", "Brembo", "P56045", "Nissan Tsuru 1992-2017", 385],
  ["BAL-TSU-D2", "Balatas delanteras cerámicas", "Wagner", "QC1175", "Nissan Tsuru 1992-2017", 460],
  ["BAL-AVE-D", "Balatas delanteras", "Bosch", "BP1394", "Chevrolet Aveo 2008-2017", 420],
  ["FIL-ACE-TSU", "Filtro de aceite", "Fram", "PH3593A", "Nissan Tsuru, Sentra, Versa", 95],
  ["FIL-AIR-AVE", "Filtro de aire", "Gonher", "GA-1052", "Chevrolet Aveo 2008-2017", 160],
  ["BUJ-NGK-4", "Juego de bujías (4)", "NGK", "BKR6E", "Nissan Tsuru, Tiida, March", 280],
  ["AMO-JET-D", "Amortiguador delantero", "Monroe", "72286", "Volkswagen Jetta A4 1999-2015", 1150],
  ["BOM-AGU-TSU", "Bomba de agua", "Gates", "42036", "Nissan Tsuru 1.6 1992-2017", 690],
  ["BAN-DIS-AVE", "Banda de distribución", "Dayco", "95254", "Chevrolet Aveo 1.6 2008-2017", 540],
  ["KIT-CLU-TSU", "Kit de clutch", "LUK", "620306100", "Nissan Tsuru 1.6 1992-2017", 2350],
  ["TER-RAD-UNI", "Termostato", "Motorad", "4407-82", "Nissan Tsuru, Sentra", 210],
  ["BAT-LTH-42", "Acumulador 42-600", "LTH", "L-42-600", "Universal compactos", 2190],
];

for (const [i, t] of TIENDAS.entries()) {
  const [r] = await db.insert(refaccionarias).values({
    nombre: t.nombre, telefono: `81000001${String(i).padStart(2, "0")}`, direccion: t.direccion, municipio: t.municipio,
    latitud: t.lat.toFixed(7), longitud: t.lng.toFixed(7), fuenteInventario: "archivo", ultimoCorteInventario: new Date(),
  });
  if (i === 0) {
    await db.insert(usuarios).values({
      rol: "refaccionaria", nombre: CUENTAS_DEMO.tienda.nombre, telefono: CUENTAS_DEMO.tienda.telefono, passwordHash: hash, refaccionariaId: r.insertId,
    });
  }
  // Cada tienda tiene casi todo, con precios y existencias distintas, para que el Radar tenga qué comparar.
  const filas = ARTICULOS.filter((_, j) => (j + i) % 5 !== 4).map(([sku, descripcion, marca, numeroParte, aplicaciones, precio], j) => ({
    refaccionariaId: r.insertId, sku, descripcion, marca, numeroParte, aplicaciones,
    textoBusqueda: textoBusquedaDe({ sku, descripcion, marca, numeroParte, aplicaciones }),
    precio: (Math.round(precio * t.factor * (1 + ((i * 7 + j * 3) % 9 - 4) / 100))).toFixed(2),
    existencia: 1 + ((i * 5 + j * 2) % 9),
  }));
  await db.insert(inventario).values(filas);
}

console.log(`[demo] Listo: ${TIENDAS.length} refaccionarias, ${ARTICULOS.length} artículos, cuentas demo con contraseña «${PASSWORD_DEMO}».`);
process.exit(0);
