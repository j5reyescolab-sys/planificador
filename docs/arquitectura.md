# Arquitectura

Local-first: todo funciona sin conexión y sin cuenta. Sincronización en la nube: más adelante.

```
ui/ (pantallas)  →  state/ (stores zustand)  →  data/ (repos + Dexie/IndexedDB)
                          ↓
                    domain/ (lógica pura: tipos zod, tiempo, disponibilidad, motor…)
asistente (voz/texto) → acciones tipadas → propuestas → el usuario acepta → stores
```

## Tecnologías
React 19 + TypeScript + Vite · Tailwind 4 · zustand · Dexie · zod · date-fns ·
Vitest (+ fake-indexeddb). Futuras: dnd-kit (arrastrar), Recharts (gráficos).

## Modelo de datos (`src/domain/types.ts`)
UserProfile (id `me`), Category, FixedSchedule, Goal, Task, CalendarEvent, PlanBlock.
Pendiente de añadir con su módulo: Proposal/Action (reorganización), DailyLog (estadísticas),
ConversationTurn (asistente). Días de la semana: 0 = lunes. Horas `HH:MM`.

Cada repo (`data/repos.ts`) valida con zod antes de escribir. Migraciones: `db.version(n+1)`.

## Navegación
Móvil: barra inferior. Ordenador: barra lateral. Rutas en `App.tsx` + `ui/components/NavBar`.
Final: Hoy · Calendario · Tareas · Progreso · Perfil + botón de micrófono global.
Solo se muestran las pantallas ya implementadas.
