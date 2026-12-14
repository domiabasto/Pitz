export function redondear(n: number): number {
  return Math.round(n * 100) / 100;
}

export function totalesPedido(precioUnitario: number, cantidad: number, envio: number) {
  const subtotal = redondear(precioUnitario * cantidad);
  const envioR = redondear(envio);
  return { subtotal, envio: envioR, total: redondear(subtotal + envioR) };
}

export function pesos(n: number | string): string {
  return Number(n).toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}
