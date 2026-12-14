# Vista previa pública en Railway

Objetivo: ver la app en una URL pública (`https://<algo>.up.railway.app`) que se actualiza sola con cada push.
Es una **vista previa con datos de prueba**: base MySQL propia, refaccionarias e inventario demo, y repartidor
**simulado** (no llama a DomiRider). No es producción.

## Qué hace el repo por sí solo
- `railway.json`: compila con `pnpm build` y arranca con `pnpm start:preview`
  (aplica migraciones → siembra datos demo si `MODO_DEMO=1` → levanta el servidor). Revisa salud en `/api/salud`.
- `MODO_DEMO=1`: crea 4 refaccionarias demo en Monterrey con inventario y 3 cuentas (contraseña `demo1234`):
  mecánico `8100000001`, refaccionaria `8100000002`, admin `8100000009`. La pantalla de entrar muestra botones para entrar con cada una.
  Sólo se siembra si la cuenta demo no existe (no duplica en cada reinicio).
- `DOMIRIDER_SIMULADO=1`: el envío avanza solo (buscando repartidor → asignado → en tienda → en camino → entregado en ~12 min).

## Pasos (una sola vez, ~10 min)
1. Entra a https://railway.com y **Login with GitHub** con la cuenta `domiabasto` (con GitHub verificado el periodo de prueba trae red completa).
2. **New Project → Deploy from GitHub repo → domiabasto/pitz**. Si no aparece, «Configure GitHub App» y dale acceso al repo `pitz`.
3. En el proyecto: **+ Create → Database → MySQL**.
4. Abre el servicio `pitz` → **Variables** → agrega:
   | Variable | Valor |
   |---|---|
   | `DATABASE_URL` | `${{MySQL.MYSQL_URL}}` |
   | `JWT_SECRET` | texto aleatorio de 32+ caracteres |
   | `MODO_DEMO` | `1` |
   | `DOMIRIDER_SIMULADO` | `1` |
5. Servicio `pitz` → **Settings → Source → Branch**: la rama con los últimos cambios (hoy `claude/project-thread-h81d0s`; cuando se integre todo, `main`).
6. **Settings → Networking → Generate Domain**. Esa es la URL pública.
7. (Opcional) **Project Settings → Environments → Enable PR Environments**: cada PR abre su propia URL y se borra al cerrarlo.

Desde ahí, cada push a la rama elegida vuelve a publicar solo.

## Costos (dic 2026)
- Plan gratis: 5 USD de uso al mes, sin tarjeta; los servicios se duermen tras unos minutos sin uso (la primera carga tarda unos segundos).
- Hobby: 5 USD/mes con 5 USD de uso incluidos, sin dormirse. Para esta vista previa debería bastar.

## Cuando llegue la integración real con Domi
Quitar `DOMIRIDER_SIMULADO` y poner `DOMIRIDER_API_URL` + `DOMIRIDER_API_KEY`. Para producción, base aparte y **sin** `MODO_DEMO`.
