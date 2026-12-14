import { Cog } from "lucide-react";
import { useState } from "react";

/** Foto de la pieza (la manda la tienda en su inventario). Sin foto, o si no carga, muestra un ícono neutro. */
export function FotoPieza({ url, alt, tam = 48, clase = "bg-humo" }: { url?: string | null; alt: string; tam?: number; clase?: string }) {
  const [fallo, setFallo] = useState(false);
  const estilo = { width: tam, height: tam };
  if (url && !fallo) {
    return <img src={url} alt={alt} loading="lazy" onError={() => setFallo(true)} style={estilo} className={`shrink-0 rounded-2xl object-cover ${clase}`} />;
  }
  return (
    <div role="img" aria-label={`${alt} (sin foto)`} style={estilo} className={`flex shrink-0 items-center justify-center rounded-2xl text-negro/30 ${clase}`}>
      <Cog size={Math.round(tam * 0.45)} strokeWidth={1.75} />
    </div>
  );
}
