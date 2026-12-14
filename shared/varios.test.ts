import { describe, expect, it } from "vitest";
import { codigoPedido } from "./codigo";
import { totalesPedido } from "./dinero";
import { envioEstimado, kmPorCalle, TABULADOR_RESPALDO } from "./envio-estimado";
import { estadoPedidoDesdeDomiRider } from "./estados";
import { coordenadaValida, distanciaKm } from "./geo";
import { terminosBusqueda } from "./texto";

describe("utilidades", () => {
  it("distancia Monterrey centro → San Pedro ≈ 9 km", () => {
    const d = distanciaKm({ lat: 25.6866, lng: -100.3161 }, { lat: 25.6573, lng: -100.4025 });
    expect(d).toBeGreaterThan(8);
    expect(d).toBeLessThan(10);
  });

  it("coordenadas", () => {
    expect(coordenadaValida(25.6, -100.3)).toBe(true);
    expect(coordenadaValida(0, 0)).toBe(false);
    expect(coordenadaValida("x", 1)).toBe(false);
  });

  it("envío estimado: mínimo, tramos y redondeo hacia arriba", () => {
    expect(envioEstimado(TABULADOR_RESPALDO, 0.5)).toBe(45);
    expect(kmPorCalle(10)).toBe(13.5);
    expect(envioEstimado({ ...TABULADOR_RESPALDO, kmTiers: [{ upToKm: 5, costPerKm: 10 }, { upToKm: 99, costPerKm: 7 }] }, 10)).toBe(Math.ceil(20 + 7 * 13.5));
  });

  it("totales", () => {
    expect(totalesPedido(385.5, 2, 59.999)).toEqual({ subtotal: 771, envio: 60, total: 831 });
  });

  it("código BR legible", () => {
    expect(codigoPedido(() => 0)).toBe("BR-AAAAAA");
    expect(codigoPedido()).toMatch(/^BR-[A-HJ-NP-Z2-9]{6}$/);
  });

  it("estado desde DomiRider nunca retrocede", () => {
    expect(estadoPedidoDesdeDomiRider("preparando", "on_the_way")).toBe("en_camino");
    expect(estadoPedidoDesdeDomiRider("en_camino", "accepted")).toBe("en_camino");
    expect(estadoPedidoDesdeDomiRider("entregado", "cancelled")).toBe("entregado");
    expect(estadoPedidoDesdeDomiRider("preparando", "completed")).toBe("entregado");
  });

  it("términos de búsqueda", () => {
    expect(terminosBusqueda("Balatas  TSURÚ a")).toEqual(["balatas", "tsuru"]);
  });
});
