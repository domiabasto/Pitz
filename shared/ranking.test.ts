import { describe, expect, it } from "vitest";
import { filtrar, marcasDisponibles, ordenar, puntaje, totalPara, type Resultado } from "./ranking";

const ahora = new Date("2026-12-14T12:00:00Z");
const base = (id: string, o: Partial<Resultado>): Resultado => ({
  id, refaccionariaId: Number(id.slice(-1)), tienda: `T${id}`, lat: 25.7, lng: -100.3, descripcion: "Balatas", marca: "Fritec",
  numeroParte: null, precio: 300, existencia: 3, distanciaKm: 3, envio: 60, minutos: 35, corteInventario: ahora, ...o,
});

describe("ranking", () => {
  const a = base("a1", { precio: 300, envio: 90, minutos: 50, distanciaKm: 8 }); // total 390
  const b = base("b2", { precio: 320, envio: 50, minutos: 30, distanciaKm: 2, marca: "Bosch" }); // total 370
  const c = base("c3", { precio: 280, envio: 120, minutos: 60, distanciaKm: 12, marca: "bosch" }); // total 400

  it("total con envío y recogiendo", () => {
    expect(totalPara(a, "envio")).toBe(390);
    expect(totalPara(a, "recoger")).toBe(300);
  });

  it("«te conviene más» premia total bajo y llegada rápida", () => {
    expect(ordenar([a, b, c], "mejor", "envio", ahora).map((r) => r.id)).toEqual(["b2", "a1", "c3"]);
  });

  it("recogiendo, gana la pieza barata cercana", () => {
    // a: 300 + 16 = 316 · b: 320 + 4 = 324 · c: 280 + 24 = 304
    expect(ordenar([a, b, c], "mejor", "recoger", ahora)[0].id).toBe("c3");
  });

  it("inventario viejo pesa en contra", () => {
    const viejo = base("d4", { precio: 300, envio: 50, minutos: 30, corteInventario: new Date("2026-12-12T00:00:00Z") });
    const fresco = base("e5", { precio: 305, envio: 50, minutos: 30 });
    expect(puntaje(viejo, "envio", ahora)).toBeGreaterThan(puntaje(fresco, "envio", ahora));
  });

  it("otros órdenes", () => {
    expect(ordenar([a, b, c], "precio", "envio")[0].id).toBe("c3");
    expect(ordenar([a, b, c], "envio", "envio")[0].id).toBe("b2");
    expect(ordenar([a, b, c], "cerca", "envio")[0].id).toBe("b2");
    expect(ordenar([a, b, c], "total", "envio").map((r) => r.id)).toEqual(["b2", "a1", "c3"]);
  });

  it("filtra por marca sin importar mayúsculas y por precio", () => {
    expect(filtrar([a, b, c], { marcas: ["BOSCH"] }).map((r) => r.id)).toEqual(["b2", "c3"]);
    expect(filtrar([a, b, c], { precioMax: 300 }).map((r) => r.id)).toEqual(["a1", "c3"]);
    expect(marcasDisponibles([a, b, c])).toEqual(["bosch", "Fritec"]);
  });
});
