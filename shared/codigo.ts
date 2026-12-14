const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O ni 1/I para dictarlo por teléfono

/** Código legible del pedido: BR-XXXXXX. */
export function codigoPedido(aleatorio: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALFABETO[Math.floor(aleatorio() * ALFABETO.length)];
  return `BR-${s}`;
}
