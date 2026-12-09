# Pendientes

Hecho: módulos 1 (base, perfil), 2 (onboarding), 3 (motor + Hoy), 4 (calendario) 5 (tareas) confirmaciones ✓/✗ + Progreso básico y 6 (reorganización con propuestas).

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
- Reorganización: editar una propuesta antes de aceptar (quitar cambios sueltos) y aplicar
  sola las pequeñas en modo flexible (mover <1 h dentro del día) con deshacer: hace falta un
  disparador automático (lo traerá el asistente). Hoy toda propuesta pide confirmación.
- Reorganización: el deshacer vive solo en la sesión (se pierde al recargar).
