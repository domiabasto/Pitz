import { describe, expect, it, vi } from "vitest";
import { crearClienteSimulado, estadoSimulado } from "./domirider-simulado";
import { crearClienteDomiRider, cuerpoCrearEnvio, ErrorDomiRider, type DatosEnvio } from "./domirider";

const datos: DatosEnvio = {
  pedidoId: 7, codigo: "PZ-ABC234",
  tienda: { nombre: "Refacciones Lupita", telefono: "8111111111", direccion: "Av. Juárez 1", lat: 25.68, lng: -100.31 },
  taller: { nombre: "Taller Don Beto", telefono: "8122222222", direccion: "Calle 2", lat: 25.7, lng: -100.29 },
  descripcion: "Balatas", cantidad: 2, precioUnitario: 385, subtotal: 770, envioCotizado: 65,
};

function respuesta(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });
}

describe("cliente DomiRider", () => {
  it("arma el pedido externo con el subtotal que el repartidor paga en tienda", () => {
    const c = cuerpoCrearEnvio(datos);
    expect(c.externalOrderId).toBe("pitz_7");
    expect(c.orderTotal).toBe(770);
    expect(c.quotedDeliveryFee).toBe(65);
    expect(c.originLatitude).toBe(25.68);
    expect(c.customerName).toBe("Taller Don Beto");
  });

  it("manda la llave y lee la respuesta de /orders", async () => {
    const f = vi.fn(async () => respuesta({ success: true, deliveryOrderId: "DR-1", orderCode: "PZ-9", deliveryFee: 70, estimatedArrival: "2026-12-14T20:00:00.000Z" }, 201));
    const dr = crearClienteDomiRider({ url: "https://x.test/api/external/", key: "dr_live_k", fetchImpl: f as any });
    const r = await dr.crearEnvio(datos);
    expect(r).toMatchObject({ deliveryOrderId: "DR-1", envio: 70 });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://x.test/api/external/orders");
    expect((init.headers as Record<string, string>)["X-API-Key"]).toBe("dr_live_k");
  });

  it("convierte errores de DomiRider en mensaje legible", async () => {
    const f = vi.fn(async () => respuesta({ error: "Invalid originLatitude/originLongitude" }, 400));
    const dr = crearClienteDomiRider({ url: "https://x.test", key: "k", fetchImpl: f as any });
    await expect(dr.crearEnvio(datos)).rejects.toThrow(ErrorDomiRider);
  });

  it("lee estadoReal y la ubicación del repartidor", async () => {
    const f = vi.fn(async () => respuesta({ status: "assigned", estadoReal: "on_the_way", riderName: "Luis", riderLatitude: 25.69, riderLongitude: -100.3 }));
    const dr = crearClienteDomiRider({ url: "https://x.test", key: "k", fetchImpl: f as any });
    expect(await dr.estado("DR-1")).toMatchObject({ estadoReal: "on_the_way", repartidorNombre: "Luis", repartidorLat: 25.69 });
  });

  it("tabulador: usa el de DomiRider y si falla, el de respaldo", async () => {
    const ok = crearClienteDomiRider({ url: "https://x.test", key: "k", fetchImpl: (async () => respuesta({ services: [{ serviceType: "standard", basePrice: 25, costPerKm: 9, kmTiers: null, slaMinutes: 60 }] })) as any });
    expect((await ok.tabulador()).basePrice).toBe(25);
    const mal = crearClienteDomiRider({ url: "https://x.test", key: "k", fetchImpl: (async () => { throw new Error("sin red"); }) as any });
    expect((await mal.tabulador()).basePrice).toBe(20);
  });

  it("sin configurar no está activo", () => {
    expect(crearClienteDomiRider({ url: "", key: "" }).configurado()).toBe(false);
  });
});

describe("DomiRider simulado (vista previa)", () => {
  it("avanza el estado con el tiempo", () => {
    expect(estadoSimulado(0)).toBe("pending");
    expect(estadoSimulado(2)).toBe("accepted");
    expect(estadoSimulado(6)).toBe("on_the_way");
    expect(estadoSimulado(30)).toBe("completed");
  });
  it("crea un envío y lo reporta entregado a los 12 min", async () => {
    let ahora = 1_800_000_000_000;
    const dr = crearClienteSimulado(() => ahora);
    const punto = { nombre: "x", telefono: "8100000000", direccion: "x" };
    const e = await dr.crearEnvio({
      pedidoId: 7, codigo: "PZ-ABC123", descripcion: "Balatas", cantidad: 1, precioUnitario: 100, subtotal: 100, envioCotizado: 50,
      tienda: { ...punto, lat: 25.67, lng: -100.31 }, taller: { ...punto, lat: 25.7, lng: -100.35 },
    });
    expect(e.deliveryOrderId).toMatch(/^sim_7_/);
    expect((await dr.estado(e.deliveryOrderId)).estadoReal).toBe("pending");
    ahora += 13 * 60_000;
    const fin = await dr.estado(e.deliveryOrderId);
    expect(fin.estadoReal).toBe("completed");
    expect(fin.repartidorLat).toBeCloseTo(25.7);
  });
});
