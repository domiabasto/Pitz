# Birlo

Marketplace de refaccionarias para mecánicos en Nuevo León. El mecánico escribe la pieza y ve en un **mapa** las
refaccionarias que la tienen, con **precio de la pieza + envío** y una **lista ordenada por lo que más le conviene**.
La pieza llega al taller en menos de una hora con **DomiRider**, o el mecánico pasa a recogerla.

## Cómo funciona (MVP)

1. **Inventario real primero.** Cada refaccionaria sube su inventario (CSV exportado de Excel o de su sistema).
   Más adelante: conectores a Aspel SAE, Microsip, CONTPAQi, Odoo, SAP B1.
2. **Búsqueda con mapa gratis** (Leaflet + OpenStreetMap, sin llaves ni costo). Pines con el total; el amarillo es
   la mejor opción. Orden: *Te conviene más*, total, pieza, envío o cercanía. Filtros por marca y precio.
   Envío / Paso a recoger.
3. **Cotización como respaldo.** Si nadie tiene la pieza cargada, el mecánico pide cotización y las refaccionarias
   en el radio (15 km por defecto) contestan precio, marca y tiempo. Se ven en el mismo mapa y lista.
4. **Pedido.** La tienda confirma que la pieza sigue ahí («Sí la tengo») y en ese momento Birlo pide el repartidor a
   DomiRider. Pago en efectivo: el repartidor paga la pieza en mostrador y cobra pieza + envío en el taller.
5. **Seguimiento.** Birlo consulta a DomiRider cada 20 s y muestra repartidor, ubicación y estado.

Roles: **mecánico** (se registra solo), **refaccionaria** (alta por admin), **admin**.

## Stack

React 19 + Tailwind 4 + wouter (`client/`) · Express + tRPC (`server/`) · MySQL + Drizzle (`drizzle/`) ·
lógica compartida y probada en `shared/`. pnpm, Vitest.

## Arranque local

```bash
pnpm install
cp .env.example .env        # llena DATABASE_URL y JWT_SECRET
pnpm db:migrate             # crea las tablas
pnpm crear-admin "Tu nombre" 8112345678 "contraseña-segura"
pnpm dev                    # http://localhost:3000
```

Comandos: `pnpm check` (TypeScript), `pnpm test`, `pnpm build`, `pnpm start` (producción, sirve `dist/`).

## DomiRider

Se conecta por la API externa de DomiRider (`DOMIRIDER_API_URL`, `DOMIRIDER_API_KEY`). Sin esas variables Birlo
funciona igual, pero no pide repartidores. Detalle y lo que falta del lado de DomiRider:
[`docs/INTEGRACION_DOMIRIDER.md`](docs/INTEGRACION_DOMIRIDER.md).

## Mapa

`client/src/components/Mapa.tsx` usa los mosaicos públicos de OpenStreetMap. Están bien para arrancar; si el uso
crece, cambiar la URL a un proveedor con plan gratuito propio (MapTiler, Stadia) para respetar la política de OSM.
