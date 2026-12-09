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
