import { useState } from "react";
import { pesos } from "@shared/dinero";
import type { Entrega, Resultado } from "@shared/ranking";
import { Error } from "./Layout";

/** Hoja de confirmación antes de crear el pedido. */
export function ConfirmarPedido({
  r, entrega, conCantidad, onConfirmar, onCerrar, ocupado, error,
}: {
  r: Resultado;
  entrega: Entrega;
  conCantidad?: boolean;
  onConfirmar: (cantidad: number) => void;
  onCerrar: () => void;
  ocupado?: boolean;
  error?: string;
}) {
  const [cantidad, setCantidad] = useState(1);
  const max = Math.max(1, Math.min(r.existencia ?? 50, 50));
  const subtotal = r.precio * (conCantidad ? cantidad : 1);
  const envio = entrega === "envio" ? r.envio : 0;
  return (
    <div className="fixed inset-0 z-[2000] flex items-end justify-center bg-negro/60 sm:items-center" onClick={onCerrar}>
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm text-gris">{r.tienda}</p>
        <h2 className="text-lg font-bold leading-tight">{r.descripcion}</h2>
        <p className="text-sm text-gris">{[r.marca, r.numeroParte && `#${r.numeroParte}`].filter(Boolean).join(" · ")}</p>
        {conCantidad && (
          <div className="mt-4 flex items-center gap-3">
            <span className="etiqueta mb-0">Piezas</span>
            <button className="btn-borde px-3 py-1" onClick={() => setCantidad(Math.max(1, cantidad - 1))}>−</button>
            <span className="w-6 text-center font-bold">{cantidad}</span>
            <button className="btn-borde px-3 py-1" onClick={() => setCantidad(Math.min(max, cantidad + 1))}>+</button>
          </div>
        )}
        <dl className="mt-4 space-y-1 text-sm">
          <div className="flex justify-between"><dt>Pieza{conCantidad && cantidad > 1 ? `s (${cantidad})` : ""}</dt><dd>{pesos(subtotal)}</dd></div>
          {entrega === "envio" && <div className="flex justify-between"><dt>Envío DomiRider (estimado)</dt><dd>{pesos(envio)}</dd></div>}
          <div className="flex justify-between border-t pt-2 text-base font-black"><dt>Total</dt><dd>{pesos(subtotal + envio)}</dd></div>
        </dl>
        <p className="mt-3 rounded-xl bg-humo p-3 text-xs text-gris">
          {entrega === "envio"
            ? "Pagas en efectivo al repartidor cuando llegue. La tienda confirma que tiene la pieza y en ese momento sale el repartidor."
            : "La tienda confirma que tiene la pieza y te la aparta. Pagas en el mostrador al recogerla."}
        </p>
        <Error mensaje={error} />
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="btn-borde" onClick={onCerrar}>Cancelar</button>
          <button className="btn-amarillo" disabled={ocupado} onClick={() => onConfirmar(conCantidad ? cantidad : 1)}>Confirmar pedido</button>
        </div>
      </div>
    </div>
  );
}
