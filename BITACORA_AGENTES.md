# Bitácora de agentes — Pitz

## 2026-12-14 16:55 — Claude — Cambio de nombre: Pitz → Birlo

**Módulos:** textos de la app, código de pedido, cliente DomiRider, documentación
**Rama / commit:** `claude/base-mvp` (PR #1)

**Qué se hizo** (dueño 2026-12-14: «la aplicación se va a llamar Birlo, porque ya existe pitz»)
- Textos, título, manifiesto, paquete y documentación dicen Birlo. El encabezado muestra «BIRLO» en texto mientras se diseña el logo.
- Código de pedido `PZ-XXXXXX` → `BR-XXXXXX`; en DomiRider el pedido externo es `birlo_<id>` y el origen propuesto `birlo` (prefijo BR).
- Sin cambios de colores ni ícono: el logo y la paleta (negro/amarillo vs azul/blanco) se deciden aparte.

**Base de datos:** ninguna (la migración inicial no cambió de estructura).

**Validación:** pnpm check ✅ · pnpm test ✅ · pnpm build ✅

**Pendiente / para el otro agente**
- Renombrar el repo en GitHub a `birlo` (lo hace el dueño) y cambiar `client/public/icono.svg` cuando esté el logo.

## 2026-12-14 16:15 — Claude — Base del MVP de Pitz

**Módulos:** todo (repo nuevo)
**Rama / commit:** `main` (commit inicial del repo nuevo)

**Qué se hizo** (dueño 2026-12-14: app aparte desde cero; cotizar para arrancar fácil pero mostrar datos reales; mapa gratis con precio + envío, opción de recoger, lista por lo que más conviene con filtros; colores negro, blanco y amarillo)
- Servidor Express + tRPC + MySQL/Drizzle: cuentas con JWT por teléfono, búsqueda en inventario real, solicitudes/cotizaciones, pedidos y panel de tienda/admin.
- Mapa Leaflet + OpenStreetMap con pines de precio; orden y filtros en `shared/ranking.ts`.
- Envío estimado sin Google: tabulador público de DomiRider (`GET /pricing`); envío real con `POST /calculate-fee` al pedir.
- Cliente DomiRider (`server/domirider.ts`): crea el envío al confirmar la tienda, sincroniza estado cada 20 s, cancela.

**Base de datos:** migración `drizzle/migrations/0000_inicial.sql` (6 tablas nuevas, no aplicada en ningún servidor).

**Validación:** pnpm check ✅ · pnpm test 24 ✅ · pnpm build ✅ · prueba completa en navegador con MariaDB local y DomiRider simulado (buscar → pedir → tienda confirma → envío creado → entregado; cotización → recoger; subir CSV). Datos de prueba sólo locales, no se subieron.

**Pendiente / para el otro agente**
- Domi: perfil de origen `pitz` y llave (ver `docs/INTEGRACION_DOMIRIDER.md`).
- Publicación: el dueño decide dónde. Necesita MySQL propio y las variables de `.env.example`.

**Riesgos o cosas a NO tocar**
- Mosaicos públicos de OSM: cambiar de proveedor si el uso crece.
