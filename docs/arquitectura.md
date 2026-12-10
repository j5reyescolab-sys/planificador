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

## Calendario (`ui/screens/CalendarScreen.tsx` + `calendar/`, lógica en `domain/calendar.ts`)
- **Día / Semana**: `TimeGrid` (cuadrícula de despertar a acostarse, bloques por categoría,
  línea de "ahora"). Cabeceras con planificado vs disponible por día (`DayHeaders`) y, en
  semana, progreso de objetivos (`WeekGoals`). **Mes**: carga diaria, fechas límite ⚑ y eventos.
- **Arrastrar** (dnd-kit; ratón o pulsación larga en táctil) solo bloques de objetivos/tareas,
  con paso de 15 min y entre días. `canPlace` rechaza solapes y horas fuera de tu horario
  despierto (aviso y el bloque vuelve). Un bloque movido queda **fijado** (`locked`): replanificar
  no lo toca. Tocar un bloque abre acciones: hecho, saltar, quitar.
- `usePlan.loadRange(from,to)` carga el rango visible; Hoy usa `load()` (semana actual).

## Tareas (`ui/screens/TasksScreen.tsx` + `tasks/`, store `state/useTasks.ts`)
- **Alta rápida**: una frase → `domain/nlp/quickTask.ts` (fecha, duración, prioridad, categoría,
  repetición; muestra lo entendido antes de crear). Es la base del analizador del asistente.
- Lista con filtros (estado, categoría) y **matriz de Eisenhower** (`domain/priorities.ts`);
  estado ○ pendiente → ◐ en curso → ● hecha; edición completa (`TaskForm`).
- **Repetición** (`domain/recurrence.ts`): al completar una tarea que se repite se crea la
  siguiente (desde hoy si va tarde). Al completar: sus bloques pasados cuentan como hechos y los
  futuros se liberan. Eliminar borra también sus bloques.
- **Al calendario**: «Encajar en mi semana» llama al motor; o se arrastra la tarea desde la
  bandeja del calendario (`calendar/TaskInbox`) a una hora → bloque fijado (`locked`).

## Confirmaciones y progreso (`domain/progress.ts`, `domain/checkin.ts`, `ui/screens/progress/`)
- Cada bloque de objetivo/tarea tiene estado: `planned` · `done` ✓ (verde) · `skipped` ✗ (rojo).
  En Hoy cada bloque lleva botones ✓/✗ (pulsar otra vez lo deja sin responder).
- **Pregunta «¿lo has hecho?»** (`CheckinBanner` + `useCheckins`, cada 30 s): cuando termina una
  actividad (o el último trozo de una sesión partida) y nadie ha respondido; una pregunta por
  actividad y día. Incluye lo pendiente de los últimos 7 días. «Luego» la pospone.
- **Recordatorios** (Perfil → Recordatorios, opt-in): aviso del navegador al empezar («Toca: …»)
  y al terminar. Solo funcionan con la app abierta. Sin permiso, todo ocurre dentro de la app.
- **Progreso** (`/progreso`): por objetivo, fila de la semana (✓ verde, ✗ rojo, ? sin confirmar,
  discontinua = por venir), meta, racha de semanas cumplidas y barras de las últimas 8 semanas;
  gráfico apilado general y constancia = hechas ÷ (hechas + no hechas). Tocar un día cambia la marca.
- El motor **no cuenta las sesiones saltadas** (✗) para la cuota semanal: al replanificar intenta
  recuperarlas en otro día (módulo 6 lo hará con propuesta aceptable/rechazable).

## Propuestas (`domain/proposal.ts`, tabla `proposals` en IndexedDB v2)
`Proposal` guarda motivo, cambios (para mostrar antes → después), bloques resultantes, los que
desaparecen, eventos a crear/quitar y la huella del plan. Las crean la UI (Hoy → Reorganizar,
calendario → cancelar compromiso) y, más adelante, el asistente (`origin: 'assistant'`): una
sola vía para que nada cambie el calendario sin que el usuario lo vea.

## Asistente (`src/assistant/`, `state/useAssistant.ts`, `ui/assistant/`)
Ver `docs/asistente.md`. Capas: nlu → dialog → Effect → run (stores) → propuesta.

## Estadísticas (`domain/stats.ts`, `ui/screens/progress/`)
`hoursByCategory` (hecho vs planificado, semana/mes), `monthlyEvolution` (6 meses), `rewards` (premios por constancia: rachas, constancia ≥80 %, tareas). La pantalla carga ~26 semanas de bloques.

## Hoy y comidas por día (`ui/screens/today/`, `components/MealTimeEditor`)
Hoy: cabecera + progreso, avisos plegados, «Replanificar», «Ajustar el día» plegado y la
línea del día (tarjetas para objetivos/tareas/compromisos; comidas, trayectos y descansos
discretos; huecos libres ≥ 30 min). **Cambiar hora** de una comida (en Hoy o tocando la comida en
el calendario) crea una propuesta con un `DayLimit{kind:'mealAt', meal, time}`: solo ese día;
la rutina del perfil no cambia. Onboarding y Perfil comparten `MealsEditor`.

**Editar cualquier bloque** (`components/BlockEditor`, `usePlan.editBlock`): botón «Editar» en cada tarjeta de Hoy y «Editar hora» en la hoja del calendario → día, hora y duración. Valida con `canPlace` (horario despierto, sin pisar nada); queda fijado (`locked`).

**¿Por qué este plan?** (`domain/explain.ts`, `today/WhyPlan`): por objetivo, razones calculadas con los bloques reales (días, concentración, espaciado, cronotipo, «no mover») y consejos con «Aplicar este formato» (mismas horas semanales, otro reparto: sesiones <45 min → más largas, >4 h → partir, 1 sola sesión → 2). Avisa de días con ≥3 temas de concentración.

**Avisos con respuesta** (`notify.ts`, `public/sw.js`, `ui/screens/ConfirmScreen`): los avisos salen por el service worker con botones ✓ Hecho / ✗ No hecho; el botón abre `#/confirmar?s=…&ids=…`, que apunta la respuesta. Perfil → «Enviar aviso de prueba» lo valida. Siguen limitados a cuando el navegador/app está en marcha (sin servidor push).
Dos avisos por actividad: al empezar «¿Estás preparado?» (▶ Empiezo / ⏰ 15 min más tarde, que mueve el bloque con `editBlock`) y al acabar «¿Lo has hecho?» (✓ / ✗). Perfil → «Probar aviso de inicio/final».

**Nunca sin plan** (`domain/relax.ts`, `components/GoalFit`): si los objetivos no caben, `reduceGoals` recorta sesiones de menos a más prioritario (flexibles → imprescindibles → «no mover»); onboarding/Perfil lo explican con «Ajustar por mí» y no bloquean; `generate`/propuestas lo aplican solo a esa semana y lo avisan. Copia: `data/backup.ts`, `sync/google.ts` (Drive appDataFolder), `storage.persist()` y aviso en Hoy si hace ≥7 días.
