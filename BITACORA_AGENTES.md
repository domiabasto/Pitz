# Bitácora de agentes — Pitz

## 2026-12-14 23:20 — Claude — Vista previa pública en Railway (datos demo + DomiRider simulado)

**Módulos:** Servidor, Entrar, despliegue
**Rama / commit:** `claude/project-thread-h81d0s` (sale de `claude/project-thread-7rktup`, PR hacia esa rama)

**Qué se hizo** (dueño 2026-12-14: «publicar cambios en un dominio público para ver cambios y la app»)
- `railway.json` + `pnpm start:preview`: migraciones → datos demo → servidor. El build ahora también empaqueta `scripts/migrar.ts` y `scripts/sembrar-demo.ts` en `dist/scripts/`.
- `MODO_DEMO=1`: `scripts/sembrar-demo.ts` crea 4 refaccionarias demo en Monterrey, 12 artículos y cuentas mecánico/tienda/admin (`demo1234`); Entrar muestra botones para usarlas (`auth.demo`).
- `DOMIRIDER_SIMULADO=1`: `server/domirider-simulado.ts`, el envío avanza solo con el tiempo (~12 min hasta entregado) y mueve al repartidor de la tienda al taller.
- Guía para el dueño: `docs/DESPLIEGUE_RAILWAY.md`.

**Archivos clave**
- `server/domirider-simulado.ts`, `server/domirider.ts` (elige simulado por variable), `server/env.ts`
- `scripts/sembrar-demo.ts`, `shared/demo.ts`, `server/routers/auth.ts`, `client/src/pages/Entrar.tsx`
- `railway.json`, `package.json` (build, `start:preview`, `engines`, `packageManager`)

**Base de datos:** ninguna migración nueva. Los datos demo sólo se crean con `MODO_DEMO=1`.

**Validación:** pnpm check ✅ · pnpm test 27 ✅ · pnpm build ✅ · `pnpm start:preview` contra MariaDB local: migra, siembra, entrar con botón demo, Radar con 4 tiendas, compra + confirmación de tienda crea envío simulado. Base local borrada.

**Pendiente / para el otro agente**
- El dueño crea el proyecto en Railway (pasos en la guía). Cuando se integre a `main`, cambiar la rama en Railway.

**Riesgos o cosas a NO tocar**
- Nunca poner `MODO_DEMO=1` ni `DOMIRIDER_SIMULADO=1` en producción.

## 2026-12-14 17:10 — Claude — Inicio sin mapa; el Radar se abre al buscar

**Módulos:** Buscar / Inicio (mecánico)
**Rama / commit:** `claude/project-thread-7rktup` (PR #2)

**Qué se hizo** (dueño 2026-12-14: «como en DomiRider, una pestaña tipo inicio con buscador; el mapa se abre cuando ya buscaste una pieza»)
- Nueva pantalla de Inicio (sin mapa): «¿Qué pieza necesitas hoy?» con buscador grande y Envío/Recojo, pedidos en curso, búsquedas recientes (guardadas en el teléfono, se pueden borrar), 9 categorías que más se piden y acceso a pedir cotización.
- Al buscar se abre el Radar; botón ← y el «atrás» del celular regresan al Inicio.
- La pestaña «Buscar pieza» ahora se llama «Inicio».

**Archivos clave**
- `client/src/components/Inicio.tsx` — nueva
- `client/src/pages/mecanico/Buscar.tsx` — Inicio ↔ Radar, historial
- `client/src/App.tsx` — nombre de la pestaña

**Base de datos:** ninguna

**Validación:** pnpm check ✅ · pnpm test 25 ✅ · pnpm build ✅ · navegador 390×844 con datos simulados (inicio, buscar desde reciente, atrás, botón volver). Archivos de prueba borrados.

**Pendiente / para el otro agente**
- «Mis carros» guardados en Inicio (hoy el vehículo va en el texto de búsqueda).

**Riesgos o cosas a NO tocar**
- Ninguno nuevo.

## 2026-12-14 16:40 — Claude — Pantalla Buscar con el diseño «Radar» + foto de la pieza

**Módulos:** Buscar (mecánico), inventario de tienda
**Rama / commit:** `claude/project-thread-7rktup` (sale de `claude/base-mvp`, PR hacia esa rama)

**Qué se hizo** (dueño 2026-12-14: de 10 propuestas eligió la 01 «Radar»; pidió que los resultados traigan foto del producto)
- Buscar: fondo negro, buscador con selector Envío/Recojo, mapa noche (mosaicos OSM invertidos con CSS, sin costo) y hoja blanca con la opción que más conviene: foto, total, desglose, minutos, distancia, diferencia contra la más barata y botón «Pedir · llega h:mm». Tocar un pin o un renglón cambia la tarjeta («Seleccionada»).
- Orden (te conviene, total, pieza, envío, distancia) y filtros (marca, precio máximo) en chips; lista compacta con foto.
- Foto de la pieza: columna opcional `foto|imagen|url foto` en el CSV de inventario (sólo ligas https); sin foto se ve un ícono neutro.
- Cotizaciones siguen con `Resultados` (lista clásica), no se tocaron.

**Archivos clave**
- `client/src/components/Radar.tsx` — nueva pantalla de resultados
- `client/src/components/FotoPieza.tsx` — foto con respaldo
- `client/src/pages/mecanico/Buscar.tsx` — usa Radar
- `client/src/components/Mapa.tsx`, `client/src/index.css` — props `oscuro`, `clase`, `relleno` y estilos del mapa noche
- `shared/inventario-csv.ts`, `server/routers/tienda.ts`, `server/routers/catalogo.ts`, `shared/ranking.ts` — `fotoUrl`

**Base de datos:** migración `0001_foto_inventario.sql` (aditiva: `ALTER TABLE inventario ADD fotoUrl varchar(500)`), no aplicada en ningún servidor.

**Validación:** pnpm check ✅ · pnpm test 25 ✅ (nueva prueba de foto en CSV) · pnpm build ✅ · revisión en navegador 390×844 con datos simulados (envío, recojo, selección desde la lista). Archivos de prueba borrados, no se subieron.

**Pendiente / para el otro agente**
- Aplicar `0001` al publicar (`pnpm db:migrate`).
- Que las tiendas manden la foto en su CSV (o subirla desde el panel, pendiente).

**Riesgos o cosas a NO tocar**
- El modo noche es un filtro CSS sobre los mosaicos de OSM; si se cambia de proveedor de mosaicos, revisar que se siga viendo bien.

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
