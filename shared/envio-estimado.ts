/**
 * Envío ESTIMADO para mostrar en el mapa sin gastar en Google: tabulador público de DomiRider (GET /pricing)
 * con distancia en línea recta × factor de calles. El envío definitivo lo da DomiRider al confirmar el pedido.
 * Misma fórmula que DomiRider (server/delivery-pricing.ts): base + tarifa del tramo × km, con mínimo.
 */
export type Tabulador = {
  basePrice: number;
  costPerKm: number;
  kmTiers: { upToKm: number; costPerKm: number }[] | null;
  minimo: number;
  slaMinutes: number | null;
};

export const TABULADOR_RESPALDO: Tabulador = { basePrice: 20, costPerKm: 8, kmTiers: null, minimo: 45, slaMinutes: 60 };
export const FACTOR_CALLES = 1.35;

export function kmPorCalle(kmLineaRecta: number): number {
  return Math.round(kmLineaRecta * FACTOR_CALLES * 10) / 10;
}

export function envioEstimado(t: Tabulador, kmLineaRecta: number): number {
  const km = kmPorCalle(kmLineaRecta);
  let porKm = t.costPerKm;
  if (t.kmTiers?.length) {
    const orden = [...t.kmTiers].sort((a, b) => a.upToKm - b.upToKm);
    porKm = (orden.find((x) => km <= x.upToKm) ?? orden[orden.length - 1]).costPerKm;
  }
  const bruto = t.basePrice + porKm * km;
  // Redondeamos hacia arriba a pesos enteros: mejor que el definitivo salga igual o más barato.
  return Math.ceil(Math.max(bruto, t.minimo));
}

/** Minutos estimados de entrega: preparación + ~3 min por km en ciudad + 10 de asignación. */
export function minutosEstimados(kmLineaRecta: number, minutosPreparacion = 10): number {
  return Math.round(minutosPreparacion + 10 + kmPorCalle(kmLineaRecta) * 3);
}
