# AGENTS.md — Reglas para agentes (Manus y Claude)

Mismas reglas que en `domiabasto/Domi`, adaptadas a Birlo:

1. **Al empezar:** `git pull`, leer las últimas entradas de `BITACORA_AGENTES.md` y los pendientes de `todo.md`.
2. **Al terminar:** entrada nueva ARRIBA en `BITACORA_AGENTES.md`, actualizar `todo.md`, commit y push. Ambos archivos sólo crecen.
3. **Claude** trabaja en ramas `claude/<descripcion>` + Pull Request; **Manus** publica. Nada de merge a `main`, deploy,
   cobros ni cambios de datos de producción sin aprobación explícita del dueño.
4. **Base de datos:** migraciones sólo aditivas (`pnpm db:generate` → revisar el SQL → `pnpm db:migrate`).
5. **Validar antes de commit:** `pnpm check`, `pnpm test`, `pnpm build`.
6. **Secretos:** nunca subir `.env`, llaves ni contraseñas.
7. **Idioma:** todo en español. Commits: `feat(busqueda): …`, `fix(tienda): …`, `docs(agentes): …`.
8. **Cambios quirúrgicos:** no tocar módulos fuera de la tarea. Lo de DomiRider se cambia en `domiabasto/Domi`, no aquí.
