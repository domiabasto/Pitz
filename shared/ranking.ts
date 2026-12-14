/**
 * Orden y filtros de resultados de búsqueda para el mecánico.
 * «Mejor opción» = lo que más le conviene: costo total (pieza + envío, o sólo pieza si recoge) y, a costo parecido,
 * lo que llega antes y lo que tiene inventario más reciente.
 */
export type Resultado = {
  id: string; // «inv-123» o «cot-45»
  refaccionariaId: number;
  tienda: string;
  lat: number;
  lng: number;
  descripcion: string;
  marca: string | null;
  numeroParte: string | null;
  precio: number;
  existencia: number | null;
  distanciaKm: number;
  envio: number; // estimado
  minutos: number; // estimado
  corteInventario: Date | null; // cuándo se actualizó ese inventario
  fotoUrl?: string | null; // foto de la pieza, si la tienda la mandó
};

export type Orden = "mejor" | "total" | "precio" | "envio" | "cerca";
export type Entrega = "envio" | "recoger";

export type Filtros = {
  marcas?: string[];
  precioMax?: number | null;
  distanciaMaxKm?: number | null;
  soloEnExistencia?: boolean;
};

export function totalPara(r: Resultado, entrega: Entrega): number {
  return entrega === "recoger" ? r.precio : r.precio + r.envio;
}

/** Puntaje (menor = mejor). Cada minuto de espera "cuesta" $1 y un inventario de más de 24 h, $15. */
export function puntaje(r: Resultado, entrega: Entrega, ahora = new Date()): number {
  const espera = entrega === "recoger" ? r.distanciaKm * 2 : r.minutos;
  const horasCorte = r.corteInventario ? (ahora.getTime() - r.corteInventario.getTime()) / 3_600_000 : 48;
  const viejo = horasCorte > 24 ? 15 : 0;
  return totalPara(r, entrega) + espera + viejo;
}

export function filtrar(rs: Resultado[], f: Filtros): Resultado[] {
  const marcas = (f.marcas ?? []).map((m) => m.toLowerCase());
  return rs.filter((r) =>
    (!marcas.length || (r.marca != null && marcas.includes(r.marca.toLowerCase()))) &&
    (f.precioMax == null || r.precio <= f.precioMax) &&
    (f.distanciaMaxKm == null || r.distanciaKm <= f.distanciaMaxKm) &&
    (!f.soloEnExistencia || r.existencia == null || r.existencia > 0),
  );
}

export function ordenar(rs: Resultado[], orden: Orden, entrega: Entrega, ahora = new Date()): Resultado[] {
  const clave: Record<Orden, (r: Resultado) => number> = {
    mejor: (r) => puntaje(r, entrega, ahora),
    total: (r) => totalPara(r, entrega),
    precio: (r) => r.precio,
    envio: (r) => r.envio,
    cerca: (r) => r.distanciaKm,
  };
  const k = clave[orden];
  return [...rs].sort((a, b) => k(a) - k(b) || a.precio - b.precio || a.distanciaKm - b.distanciaKm);
}

/** Marcas presentes en los resultados, para los botones de filtro. */
export function marcasDisponibles(rs: Resultado[]): string[] {
  const m = new Map<string, string>();
  for (const r of rs) if (r.marca) m.set(r.marca.toLowerCase(), r.marca);
  return [...m.values()].sort((a, b) => a.localeCompare(b, "es"));
}
