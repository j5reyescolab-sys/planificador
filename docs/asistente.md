# Asistente de voz (100 % gratuito)

Componentes independientes:
1. **Captura**: solo al pulsar el micrófono; permiso explícito; nunca en segundo plano.
2. **Voz → texto**: Web Speech API (`SpeechRecognition`, es-ES, resultados parciales en vivo).
   Chrome/Edge/Safari. Firefox no la tiene → se usa el modo texto.
3. **Lenguaje natural**: analizador propio en español (reglas + diccionarios). Ya existe la
   base para UNA tarea por frase en `domain/nlp/` (`parseQuickTask`, con tests):
   separa frases ("y", comas), detecta fechas ("mañana", "el viernes"), duraciones
   ("una hora", "30 min"), restricciones ("antes de las seis"), categoría por palabras clave
   y prioridad. Si falta algo imprescindible, pregunta.
4. **Intenciones** → **acciones tipadas** (las mismas que usa la UI) validadas con zod.
5. **Confirmación**: directa / con confirmación / pregunta, según impacto.
6. **Motor**: consultas reales (huecos libres, horas por objetivo).
7. **Respuesta**: texto + `speechSynthesis`.
8. **Contexto**: perfil + últimas entidades mencionadas ("pásalo al viernes").

Mejora futura opcional y también gratuita: modelo de lenguaje local en el navegador (WebLLM)
para frases que el analizador no entienda.

## Estado (módulo 8, hecho)
Botón flotante 🎤 en todas las pantallas → hoja `ui/assistant/AssistantSheet` (estados
escuchando/pensando/hablando, ondas, transcripción en vivo, cancelar/repetir, conversación
continua, silenciar voz, caja de texto). Primer uso: aviso de privacidad (Chrome envía el audio
a Google); nunca escucha en segundo plano.

Código (`src/assistant/`):
- `nlu/` clock (horas), split (frases y cláusulas), create (varias tareas + «dos vídeos» →
  2 tareas + «terminar de trabajar antes de las seis» → límite del día), intents, match (tarea
  por nombre o «lo/eso»).
- `reply/` respuestas por intención; `dialog.ts` gestor con pendientes (confirmar, elegir,
  hora de evento, duración de objetivo) y contexto (últimas tareas/fecha/objetivo).
- `queries.ts` consultas reales (agenda, huecos, estado de objetivo, estadísticas).
- `run.ts` ejecuta acciones con los mismos stores que la UI; todo cambio de calendario pasa por
  una **propuesta** (aceptar/rechazar). `voice/` recognizer, meter, speaker.
- Motor ampliado: `DayLimit` (focusEnd, tabla `limits`) y `Task.notBefore`.
Confirmaciones: crear tareas → tarjeta editable; borrar y crear objetivos → «¿sí/no?»;
consultas y marcar hecho → directo.
