# Pendientes

Hecho: módulos 1 (base, perfil), 2 (onboarding), 3 (motor + Hoy), 4 (calendario) 5 (tareas) y confirmaciones ✓/✗ + Progreso básico.

- **6. Reorganización**: Proposal/Action, aceptar/rechazar, "he perdido X horas".
- **7. Progreso (resto)**: horas por categoría (trabajo, proyectos, deporte, ocio, descanso),
  tareas completadas, evolución mensual, premios a la constancia. Ya hecho: ticks ✓/✗ por
  objetivo, gráfico semanal, racha y constancia (`/progreso`).
- **8. Asistente**: modo texto → voz (ver `docs/asistente.md`).
- **9.** PWA instalable (manifest + service worker), publicación, sincronización opcional.
- Preguntas progresivas tras el onboarding (p. ej. «¿sueles entrenar por la mañana?»).
- Motor: equilibrar la semana (mover carga de días llenos a ligeros) y tareas recurrentes.
- Calendario: crear/editar eventos puntuales y bloques a mano; redimensionar bloques; mover
  entre días arrastrando también en el móvil con scroll (revisar en dispositivo real).
- Tareas: el analizador de frases (`domain/nlp`) solo entiende una tarea por frase; el asistente
  (módulo 8) debe separar varias tareas, horarios («antes de las seis») y consultas.
- Tareas: reprogramar automáticamente las vencidas (módulo 6).
- Recordatorios: hoy solo con la app abierta. Con la PWA (módulo 9) se podría usar un service
  worker; los avisos con la app cerrada exigen push (servidor) → no es gratis/sin backend.
