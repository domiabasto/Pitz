# Integración Birlo ↔ DomiRider

Birlo usa la API externa de DomiRider (`domiabasto/Domi`, `server/external-api.ts`) igual que DomEats y DomiSent.
Cliente en `server/domirider.ts` (con pruebas en `server/domirider.test.ts`).

| Uso en Birlo | Endpoint DomiRider |
|---|---|
| Envío estimado en el mapa (sin costo de Google) | `GET /pricing` (tabulador, caché 10 min) + distancia en línea recta × 1.35 |
| Envío real al crear el pedido | `POST /calculate-fee` (coordenadas) |
| Pedir repartidor cuando la tienda confirma | `POST /orders` con `externalOrderId = birlo_<id>`, `orderTotal` = subtotal de piezas, `quotedDeliveryFee` |
| Seguimiento (cada 20 s y al abrir el pedido) | `GET /orders/:id/status` → `estadoReal` |
| Cancelar antes de la recolección | `POST /orders/:id/cancel` |

Pago: efectivo (`paymentStatus` vacío = `cash` en DomiRider). El repartidor paga `orderTotal` en el mostrador y
cobra pieza + envío en el taller.

## Pendiente del lado de DomiRider (PR chico en `domiabasto/Domi`)

1. Agregar `birlo: { displayName: "Birlo", orderCodePrefix: "BR" }` a `EXTERNAL_SOURCE_PROFILES` en
   `server/external-api.ts` (hoy un origen desconocido sale como «Plataforma externa», prefijo `EX`).
2. Crear la llave `dr_live_…` con `source = "birlo"` (`POST /api/external/admin/keys`) y ponerla en `DOMIRIDER_API_KEY` de Birlo.
3. (Fase 2) Generalizar `server/domisent-webhook.ts` para avisar también a Birlo y quitar el sondeo de 20 s.
