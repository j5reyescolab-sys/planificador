# Pendientes

Hecho: módulos 1 (base, perfil), 2 (onboarding), 3 (motor + Hoy), 4 (calendario) 5 (tareas) confirmaciones ✓/✗ + Progreso básico 6 (reorganización con propuestas) y 8 (asistente de texto y voz).

- **7. Progreso (resto)**: horas por categoría (trabajo, proyectos, deporte, ocio, descanso),
  tareas completadas, evolución mensual, premios a la constancia. Ya hecho: ticks ✓/✗ por
  objetivo, gráfico semanal, racha y constancia (`/progreso`).
- Asistente (`docs/asistente.md`): probar el micrófono en un móvil real (solo verificado el modo
  texto con Playwright); lista de intenciones ampliable (hábitos, recordatorios, bloques de
  trabajo/descanso con hora fija, «añade otro día»); Whisper en el navegador como STT local.
- Asistente: colocar tareas que no caben el día pedido en días siguientes (hoy salen como
  «sin hueco» y se avisa).
- **9.** PWA instalable (manifest + service worker), publicación, sincronización opcional.
- Preguntas progresivas tras el onboarding (p. ej. «¿sueles entrenar por la mañana?»).
- Motor: equilibrar la semana (mover carga de días llenos a ligeros) y tareas recurrentes.
- Calendario: crear/editar eventos puntuales y bloques a mano; redimensionar bloques; mover
  entre días arrastrando también en el móvil con scroll (revisar en dispositivo real).
- Tareas: reprogramar automáticamente las vencidas (módulo 6).
- Recordatorios: hoy solo con la app abierta. Con la PWA (módulo 9) se podría usar un service
  worker; los avisos con la app cerrada exigen push (servidor) → no es gratis/sin backend.
- Reorganización: editar una propuesta antes de aceptar (quitar cambios sueltos) y aplicar
  sola las pequeñas en modo flexible (mover <1 h dentro del día) con deshacer: hace falta un
  disparador automático. Hoy toda propuesta (también las del asistente) pide confirmación.
- Reorganización: el deshacer vive solo en la sesión (se pierde al recargar).
