import { useState } from "react";
import { Cargando, Error } from "@/components/Layout";
import { trpc } from "@/lib/trpc";

const EJEMPLO = "clave,descripcion,marca,numero de parte,aplicacion,precio,existencia\nBAL-001,Balatas delanteras,Fritec,7701,Nissan Tsuru 1992-2017,385.00,6";

export default function TiendaInventario() {
  const utils = trpc.useUtils();
  const resumen = trpc.tienda.resumenInventario.useQuery();
  const [reemplazar, setReemplazar] = useState(true);
  const subir = trpc.tienda.subirInventario.useMutation({ onSuccess: () => utils.tienda.resumenInventario.invalidate() });

  const alElegir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    subir.mutate({ csv: await archivo.text(), reemplazar });
    e.target.value = "";
  };

  if (resumen.isLoading) return <Cargando />;
  const r = resumen.data!;
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-black">Inventario</h1>
      <div className="tarjeta grid grid-cols-3 gap-2 text-center">
        <div><p className="text-2xl font-black">{r.articulos}</p><p className="text-xs text-gris">artículos</p></div>
        <div><p className="text-2xl font-black">{r.conExistencia}</p><p className="text-xs text-gris">con existencia</p></div>
        <div><p className="text-sm font-bold">{r.ultimoCorte ? new Date(r.ultimoCorte).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" }) : "Nunca"}</p><p className="text-xs text-gris">último corte</p></div>
      </div>

      <div className="tarjeta space-y-3">
        <h2 className="font-bold">Subir inventario (Excel guardado como CSV)</h2>
        <p className="text-sm text-gris">
          Exporta tu inventario desde tu sistema o Excel como <b>CSV</b>. Columnas mínimas: <b>clave, descripción, precio, existencia</b>.
          Recomendadas: marca, número de parte y aplicación (autos en los que sirve). Mientras más seguido lo subas, más pedidos te llegan:
          los mecánicos ven la hora de tu último corte.
        </p>
        <pre className="overflow-x-auto rounded-xl bg-humo p-3 text-xs">{EJEMPLO}</pre>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={reemplazar} onChange={(e) => setReemplazar(e.target.checked)} />
          El archivo es mi inventario completo (lo que no venga queda sin existencia)
        </label>
        <label className="btn-amarillo w-full cursor-pointer">
          {subir.isPending ? "Subiendo…" : "Elegir archivo CSV"}
          <input type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={alElegir} disabled={subir.isPending} />
        </label>
        <Error mensaje={subir.error?.message} />
        {subir.data && (
          <div className="text-sm">
            <p className="text-green-700">Listo: {subir.data.cargados} artículos cargados.</p>
            {subir.data.errores.length > 0 && (
              <details className="mt-1"><summary className="cursor-pointer text-gris">{subir.data.errores.length} filas con problema</summary>
                <ul className="list-disc pl-5 text-xs text-gris">{subir.data.errores.map((e, i) => <li key={i}>{e}</li>)}</ul>
              </details>
            )}
          </div>
        )}
      </div>

      <div className="tarjeta text-sm text-gris">
        <b className="text-negro">¿Tienes Aspel, Microsip, CONTPAQi, Odoo u otro sistema?</b> Avísanos: podemos conectarlo para que tu inventario se actualice solo.
        {r.sistemaErp && <> Registrado: <b>{r.sistemaErp}</b>.</>}
      </div>
    </div>
  );
}
