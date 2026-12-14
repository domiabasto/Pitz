import { describe, expect, it } from "vitest";
import { leerInventarioCsv, partirLinea, textoBusquedaDe } from "./inventario-csv";

describe("inventario CSV", () => {
  it("lee encabezados con acentos y en otro orden, con punto y coma", () => {
    const csv = "Existencia;Precio Público;Descripción;Clave;Marca;No. Parte\n6;$1,385.50;Balatas delanteras;BAL-1;Fritec;7701\n";
    const r = leerInventarioCsv(csv);
    expect(r.errores).toEqual([]);
    expect(r.filas).toEqual([{ sku: "BAL-1", descripcion: "Balatas delanteras", marca: "Fritec", numeroParte: "7701", aplicaciones: null, precio: 1385.5, existencia: 6, fotoUrl: null }]);
  });

  it("respeta comillas y reporta filas malas sin tumbar el archivo", () => {
    const csv = 'clave,descripcion,precio,existencia\nA1,"Filtro, aceite",99,2\nA2,Bujía,abc,1\nA1,Repetido,10,1\n,Sin clave,10,1';
    const r = leerInventarioCsv(csv);
    expect(r.filas.map((f) => f.descripcion)).toEqual(["Filtro, aceite"]);
    expect(r.errores).toHaveLength(3);
  });

  it("lee la foto de la pieza y sólo acepta ligas https", () => {
    const csv = "clave,descripcion,precio,existencia,foto\nA1,Balatas,385,4,https://cdn.ejemplo.mx/bal.jpg\nA2,Bujía,90,2,http://inseguro.mx/b.jpg\nA3,Filtro,80,1,no es liga";
    const r = leerInventarioCsv(csv);
    expect(r.filas.map((f) => f.fotoUrl)).toEqual(["https://cdn.ejemplo.mx/bal.jpg", null, null]);
  });

  it("avisa qué columnas faltan", () => {
    const r = leerInventarioCsv("producto,costo\nx,1");
    expect(r.filas).toEqual([]);
    expect(r.errores[0]).toContain("Faltan columnas");
  });

  it("partirLinea con comillas escapadas", () => {
    expect(partirLinea('a,"b ""c""",d', ",")).toEqual(["a", 'b "c"', "d"]);
  });

  it("texto de búsqueda normalizado", () => {
    expect(textoBusquedaDe({ sku: "X1", descripcion: "Bomba de AGUA", marca: "Gates", numeroParte: "42-1", aplicaciones: "Tsurú 2015" }))
      .toBe("bomba de agua gates 42-1 tsuru 2015 x1");
  });
});
