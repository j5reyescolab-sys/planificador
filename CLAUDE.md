# Planificador — guía rápida

PWA de organización personal: perfil → motor de planificación → calendario, tareas,
estadísticas y asistente de voz. Datos locales (IndexedDB), sin servidor.

## Reglas
- Responder en español. Respuestas cortas.
- **Todo gratuito**: nada de APIs de pago (decidido por el usuario, 2026-12-09).
  El asistente usa Web Speech API + analizador propio en español (ver `docs/asistente.md`).
- Capas: `domain/` (lógica pura, con tests) · `data/` (Dexie + repos con validación zod) ·
  `state/` (zustand) · `ui/`. La UI nunca escribe en la BD directamente: usa los stores.
- Archivos ≤ ~150 líneas, líneas ≤ 100. Sin botones que no hagan nada.
- Al terminar un cambio: actualizar `docs/` afectado y **borrar de `docs/roadmap.md`** lo hecho.

## Comandos
`npm run dev` · `npm test` · `npm run typecheck` · `npm run build`

## Docs
| Tema | Doc |
|---|---|
| Arquitectura, modelo de datos, navegación | `docs/arquitectura.md` |
| Motor de planificación | `docs/motor.md` |
| Asistente de voz | `docs/asistente.md` |
| Pendientes por módulo | `docs/roadmap.md` |
| Publicar (GitHub Pages) | `docs/publicar.md` |
