/**
 * Lectura del inventario que sube una refaccionaria (CSV exportado de Excel o de su sistema).
 * Columnas reconocidas (encabezado, en cualquier orden, sin importar acentos/mayúsculas):
 *   clave|sku|codigo · descripcion|producto|articulo · marca · numero de parte|no parte|parte
 *   aplicacion|aplicaciones · precio|precio publico · existencia|existencias|stock|cantidad
 *   foto|imagen|url foto (opcional; sólo se aceptan ligas https)
 * Acepta coma, punto y coma o tabulador como separador.
 */
import { normalizarTexto } from "./texto";

export type FilaInventario = {
  sku: string;
  descripcion: string;
  marca: string | null;
  numeroParte: string | null;
  aplicaciones: string | null;
  precio: number;
  existencia: number;
  fotoUrl: string | null;
};

export type ResultadoCsv = { filas: FilaInventario[]; errores: string[] };

const ALIAS: Record<keyof FilaInventario, string[]> = {
  sku: ["clave", "sku", "codigo", "clave articulo", "cve"],
  descripcion: ["descripcion", "producto", "articulo", "nombre"],
  marca: ["marca", "fabricante"],
  numeroParte: ["numero de parte", "no parte", "no. parte", "num parte", "parte", "numero parte"],
  aplicaciones: ["aplicacion", "aplicaciones", "vehiculos"],
  precio: ["precio", "precio publico", "precio venta", "precio 1"],
  existencia: ["existencia", "existencias", "stock", "cantidad", "inventario"],
  fotoUrl: ["foto", "imagen", "url foto", "foto url", "url imagen", "imagen url"],
};

function separador(linea: string): string {
  const cuenta = (c: string) => linea.split(c).length - 1;
  return [",", ";", "\t"].sort((a, b) => cuenta(b) - cuenta(a))[0];
}

/** Separa una línea respetando comillas dobles. */
export function partirLinea(linea: string, sep: string): string[] {
  const out: string[] = [];
  let actual = "";
  let enComillas = false;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (c === '"') {
      if (enComillas && linea[i + 1] === '"') { actual += '"'; i++; }
      else enComillas = !enComillas;
    } else if (c === sep && !enComillas) { out.push(actual); actual = ""; }
    else actual += c;
  }
  out.push(actual);
  return out.map((s) => s.trim());
}

/** Sólo ligas https bien formadas (la foto se muestra tal cual en la app). */
export function fotoValida(s: string): string | null {
  if (!s || s.length > 500) return null;
  try {
    return new URL(s).protocol === "https:" ? s : null;
  } catch {
    return null;
  }
}

function numero(s: string | undefined): number {
  if (s == null) return NaN;
  const limpio = s.replace(/[$\s]/g, "").replace(/,(?=\d{3}(\D|$))/g, "");
  return Number(limpio.replace(",", "."));
}

export function leerInventarioCsv(contenido: string, maxFilas = 50_000): ResultadoCsv {
  const lineas = contenido.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lineas.length < 2) return { filas: [], errores: ["El archivo no tiene filas de inventario."] };
  const sep = separador(lineas[0]);
  const encabezado = partirLinea(lineas[0], sep).map((h) => normalizarTexto(h));
  const col = {} as Record<keyof FilaInventario, number>;
  for (const campo of Object.keys(ALIAS) as (keyof FilaInventario)[]) {
    col[campo] = encabezado.findIndex((h) => ALIAS[campo].includes(h));
  }
  const faltan = (["sku", "descripcion", "precio", "existencia"] as const).filter((c) => col[c] < 0);
  if (faltan.length) {
    return { filas: [], errores: [`Faltan columnas: ${faltan.join(", ")}. Encabezados leídos: ${encabezado.join(" | ")}`] };
  }
  const filas: FilaInventario[] = [];
  const errores: string[] = [];
  const vistos = new Set<string>();
  for (let i = 1; i < lineas.length && filas.length < maxFilas; i++) {
    const c = partirLinea(lineas[i], sep);
    const v = (campo: keyof FilaInventario) => (col[campo] >= 0 ? (c[col[campo]] ?? "").trim() : "");
    const sku = v("sku");
    const descripcion = v("descripcion");
    const precio = numero(v("precio"));
    const existencia = Math.floor(numero(v("existencia")));
    if (!sku || !descripcion) { errores.push(`Fila ${i + 1}: falta clave o descripción.`); continue; }
    if (!Number.isFinite(precio) || precio <= 0) { errores.push(`Fila ${i + 1} (${sku}): precio inválido.`); continue; }
    if (!Number.isFinite(existencia) || existencia < 0) { errores.push(`Fila ${i + 1} (${sku}): existencia inválida.`); continue; }
    if (vistos.has(sku)) { errores.push(`Fila ${i + 1}: la clave ${sku} está repetida; se usa la primera.`); continue; }
    vistos.add(sku);
    filas.push({
      sku: sku.slice(0, 80),
      descripcion: descripcion.slice(0, 255),
      marca: v("marca").slice(0, 80) || null,
      numeroParte: v("numeroParte").slice(0, 80) || null,
      aplicaciones: v("aplicaciones") || null,
      precio: Math.round(precio * 100) / 100,
      existencia,
      fotoUrl: fotoValida(v("fotoUrl")),
    });
  }
  return { filas, errores: errores.slice(0, 50) };
}

export function textoBusquedaDe(f: Pick<FilaInventario, "descripcion" | "marca" | "numeroParte" | "aplicaciones" | "sku">): string {
  return normalizarTexto([f.descripcion, f.marca, f.numeroParte, f.aplicaciones, f.sku].filter(Boolean).join(" "));
}
