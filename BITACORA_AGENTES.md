# Bitácora de agentes — Pitz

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
