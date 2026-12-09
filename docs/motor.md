# Motor de planificación

Determinista y explicable (sin IA). Código en `src/domain/engine/` (lógica pura, con tests).
Entrada: perfil, horarios fijos, objetivos, tareas, eventos, semana, "ahora" y bloques a
conservar. Salida (`PlanResult`): bloques, tareas sin hueco, avisos y propuestas de ajuste.

1. **Línea de tiempo** (`grid.ts`): por día, sueño → ventana despierto; horarios fijos,
   trayectos (ida y vuelta), eventos y comidas = ocupado. Una comida que empieza dentro de un
   horario fijo (comer en la oficina) se da por incluida; tras un trayecto se retrasa.
   Si te acuestas pasada la medianoche, el día se corta a las 24:00.
2. **Viabilidad** (`domain/feasibility.ts`): demanda de objetivos vs tiempo utilizable
   (libre − `slackPercent` − descansos). Trabajo/estudio/proyecto/formación solo cuentan días
   que no son de descanso. A mitad de semana se pide la parte proporcional de la cuota.
   Si no cabe → `status: 'infeasible'`, **no se genera nada** y `suggestions` dice qué quitar.
3. **Reservas**: cada día tiene `budget` = libre × (1 − margen). Tras cada actividad se
   reserva un descanso (`breakMin`); los descansos que no separan dos actividades se
   eliminan y quedan como tiempo libre. Nunca se llena el 100 %.
4. **Colocación** (`place.ts`, `jobs.ts`), por fases: objetivos imprescindibles/protegidos →
   tareas P1 → P2 → resto de objetivos → P3 → P4 (P4 solo hasta el 85 % del presupuesto).
   Dentro de objetivos: primero lo más restringido (no va en días de descanso) y las sesiones
   más largas. Cada trabajo se prueba en todos los días y huecos (cada 15 min) y gana la
   mayor puntuación.
5. **Puntuación** (`score.ts`): energía según cronotipo y tipo de actividad (concentración →
   horas de energía; ocio → tarde; deporte → mañana/tarde; casa → horas bajas) + franja
   preferida + continuidad con la actividad anterior + pegarse a los bordes del hueco
   (menos fragmentación) − urgencia·hora − carga del día − exceso de concentración (>4 h) −
   días consecutivos del mismo objetivo. Un objetivo: una sesión por día.
6. **Trozos**: sesiones/tareas de concentración o casa mayores que el bloque preferido
   (90 / 45 min) + 30 se parten en trozos iguales el mismo día, con descanso entre ellos.
7. **Último recurso**: si algo no cabe, se reintenta usando hasta la mitad del margen de
   imprevistos (nunca P4). Si aun así no cabe → `unplaced` + propuesta ("pásala a la
   semana que viene…"). Las tareas vencidas avisan y se colocan cuanto antes.

Primera generación (`state/usePlan.ts` → `generate()`): se aplica directa. Lo que no se toca
(`domain/replan.ts` → `isKept`): bloques respondidos (✓/✗), fijados por el usuario o ya
empezados. Las sesiones ✗ no cuentan para la cuota: se recuperan en otro día.

## Reorganización con propuesta (`domain/replan.ts`, `state/useProposals.ts`)
`buildProposal(base, plan actual, cambio)` recalcula desde ahora con el cambio y devuelve la
**diferencia** (mover / añadir / quitar, `diffPlans`) sin escribir nada. El usuario acepta o
rechaza; al aceptar se reemplaza el plan futuro y se puede deshacer. Si entre medias el plan
cambia (otra pestaña, otra acción), la propuesta caduca (`baseHash`). Disparadores:
- **He perdido X tiempo** y **compromiso inesperado** → se añade un evento y se recoloca lo
  afectado (también los bloques fijados por el usuario que chocan).
- **Cancelar compromiso** (en el calendario) → se libera el hueco y el motor lo aprovecha.
- **Sesiones no hechas / tareas vencidas / día >90 % ocupado** (`reorgSignals`) → se sugiere
  «Proponer cambios»; **Replanificar** → propuesta desde ahora (también redistribuye la semana
  cuando está cargada: el motor reparte con penalización por carga).
Si con el cambio los objetivos ya no caben: no hay propuesta, solo la explicación y ajustes.
Pendiente: aplicar solas las propuestas pequeñas en modo flexible (necesita disparador
automático) y editarlas antes de aceptar.
