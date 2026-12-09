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
PlanBlock también guarda los fijos, comidas y trayectos de cada día (calendario sin
recalcular). Plan: `data` → `usePlan` (generar/guardar/marcar hecho) → pantalla Hoy.
Pendiente de añadir con su módulo: Proposal/Action (reorganización), DailyLog (estadísticas),
ConversationTurn (asistente). Días de la semana: 0 = lunes. Horas `HH:MM`.

Cada repo (`data/repos.ts`) valida con zod antes de escribir. Migraciones: `db.version(n+1)`.

## Navegación
Móvil: barra inferior. Ordenador: barra lateral. Rutas en `App.tsx` + `ui/components/NavBar`.
Final: Hoy · Calendario · Tareas · Progreso · Perfil + botón de micrófono global.
Solo se muestran las pantallas ya implementadas.

## Onboarding (`ui/screens/onboarding/`)
4 pasos sobre un borrador local (no se guarda hasta "Empezar"; "Saltar" guarda lo que haya):
1. Nombre + perfil base (`domain/presets.ts`: estudiante, empleado, autónomo/creador, personal).
2. Sueño, días de descanso, horarios fijos. 3. Objetivos + viabilidad. 4. Preferencias.
Se muestra si `profile.onboarded` es falso; Perfil → "Repetir configuración inicial".
Componentes reutilizados en Perfil: `FixedList`, `GoalEditor`, `FeasibilityBanner`.
