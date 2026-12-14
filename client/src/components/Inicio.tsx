/**
 * Inicio del mecánico (sin mapa): pedidos en curso, búsquedas recientes y categorías de piezas.
 * El mapa «Radar» se abre hasta que busca una pieza.
 */
import { ChevronRight, Clock, FileQuestion, X } from "lucide-react";
import { Link } from "wouter";
import { pesos } from "@shared/dinero";
import { EstadoPedido } from "./EstadoPedido";
import { trpc } from "@/lib/trpc";

const CLAVE_RECIENTES = "pitz:busquedas-recientes";
const MAX_RECIENTES = 6;

export function leerRecientes(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_RECIENTES) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, MAX_RECIENTES) : [];
  } catch {
    return [];
  }
}

export function guardarReciente(q: string): string[] {
  const lista = [q, ...leerRecientes().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, MAX_RECIENTES);
  try { localStorage.setItem(CLAVE_RECIENTES, JSON.stringify(lista)); } catch { /* modo privado */ }
  return lista;
}

export function borrarRecientes() {
  try { localStorage.removeItem(CLAVE_RECIENTES); } catch { /* modo privado */ }
}

const CATEGORIAS = [
  "Balatas", "Filtro de aceite", "Bujías", "Amortiguadores", "Kit de clutch", "Banda de distribución",
  "Bomba de agua", "Batería", "Aceite de motor",
];

const EN_CURSO = new Set(["por_confirmar", "preparando", "listo_recoger", "en_camino"]);

export function Inicio({ recientes, onBuscar, onBorrarRecientes }: {
  recientes: string[];
  onBuscar: (q: string) => void;
  onBorrarRecientes: () => void;
}) {
  const pedidos = trpc.pedidos.mios.useQuery(undefined, { refetchInterval: 20000 });
  const enCurso = (pedidos.data ?? []).filter(({ p }) => EN_CURSO.has(p.estado)).slice(0, 3);

  return (
    <div className="min-h-[60vh] rounded-t-[28px] bg-white px-5 pb-10 pt-6">
      {enCurso.length > 0 && (
        <section className="mb-7">
          <Titulo texto="En camino a tu taller" />
          <div className="space-y-2">
            {enCurso.map(({ p, tienda }) => (
              <Link key={p.id} href={`/pedidos/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-negro p-4 text-white">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.descripcion}</p>
                  <p className="mb-1.5 truncate text-xs text-white/60">{p.codigo} · {tienda}</p>
                  <span className="[&>span]:bg-amarillo [&>span]:text-negro"><EstadoPedido estado={p.estado} /></span>
                </div>
                <span className="text-lg font-black">{pesos(p.total).replace(".00", "")}</span>
                <ChevronRight size={18} className="text-white/50" aria-hidden />
              </Link>
            ))}
          </div>
        </section>
      )}

      {recientes.length > 0 && (
        <section className="mb-7">
          <div className="flex items-center justify-between">
            <Titulo texto="Buscaste hace poco" />
            <button onClick={onBorrarRecientes} className="-mt-3 flex h-9 items-center gap-1 text-xs font-semibold text-gris">
              <X size={14} aria-hidden /> Borrar
            </button>
          </div>
          <ul>
            {recientes.map((r) => (
              <li key={r} className="border-t border-negro/[.07] first:border-t-0">
                <button onClick={() => onBuscar(r)} className="flex h-12 w-full items-center gap-3 text-left">
                  <Clock size={17} className="shrink-0 text-gris" aria-hidden />
                  <span className="flex-1 truncate font-medium">{r}</span>
                  <ChevronRight size={17} className="text-negro/30" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-7">
        <Titulo texto="Lo que más se pide" />
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIAS.map((c, i) => (
            <button key={c} onClick={() => onBuscar(c.toLowerCase())}
              className={`flex h-20 flex-col justify-between rounded-2xl p-3 text-left text-[13px] font-bold leading-tight hyphens-auto break-words ${i === 0 ? "bg-amarillo" : "bg-humo"}`}>
              <span className={`text-[11px] font-black ${i === 0 ? "text-negro/50" : "text-negro/30"}`}>{String(i + 1).padStart(2, "0")}</span>
              {c}
            </button>
          ))}
        </div>
      </section>

      <Link href="/solicitudes/nueva" className="flex items-center gap-3 rounded-2xl border border-negro/10 p-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amarillo"><FileQuestion size={20} aria-hidden /></span>
        <span className="flex-1">
          <span className="block font-bold">¿Pieza rara o de agencia?</span>
          <span className="block text-sm text-gris">Pide cotización y las refaccionarias te contestan en minutos.</span>
        </span>
        <ChevronRight size={18} className="text-negro/30" aria-hidden />
      </Link>
    </div>
  );
}

function Titulo({ texto }: { texto: string }) {
  return <h2 className="mb-3 text-[13px] font-extrabold uppercase tracking-wide text-gris">{texto}</h2>;
}
