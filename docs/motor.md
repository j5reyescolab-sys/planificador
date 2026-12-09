# Motor de planificación

Determinista y explicable (sin IA). Pasos:

1. **Línea de tiempo disponible** — hecho: `domain/availability.ts` (sueño, fijos, trayectos
   ida+vuelta, comidas → minutos libres por día).
2. **Viabilidad** — hecho: `domain/feasibility.ts`. Demanda (objetivos + tareas + descansos + margen) vs capacidad. Si no cabe,
   no se genera: aviso + propuestas de ajuste. También detecta sesiones que no caben enteras
   en suficientes días. El onboarding no deja avanzar con una semana imposible.
3. **Reservas**: descansos entre bloques, ocio, tiempo libre y `slackPercent` sin planificar.
4. **Colocación por fases**: objetivos esenciales/protegidos → prioridad 1 → 2 (en horas de
   más energía) → 3 (antes de su fecha) → 4 (si sobra).
   Puntuación de cada hueco: energía(hora, cronotipo) + holgura a la fecha límite +
   franja preferida + continuidad − cambios de contexto − sobrecarga del día.
5. **Partir en bloques** según `blockStyle` (90/45 min) con descansos.
6. **Equilibrar la semana**: mover lo flexible de días cargados a días ligeros.

Replanificación: solo desde "ahora", sin tocar bloques bloqueados/protegidos; el resultado
es un diff → Proposal que el usuario acepta o rechaza.
