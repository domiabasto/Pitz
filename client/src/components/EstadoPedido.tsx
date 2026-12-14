import { ETIQUETA_ESTADO } from "@shared/estados";

const COLOR: Record<string, string> = {
  por_confirmar: "bg-humo text-negro",
  preparando: "bg-amarillo text-negro",
  listo_recoger: "bg-amarillo text-negro",
  en_camino: "bg-negro text-white",
  entregado: "bg-green-100 text-green-800",
  cancelado: "bg-red-50 text-red-700",
};

export function EstadoPedido({ estado }: { estado: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${COLOR[estado] ?? "bg-humo"}`}>{ETIQUETA_ESTADO[estado as keyof typeof ETIQUETA_ESTADO] ?? estado}</span>;
}
