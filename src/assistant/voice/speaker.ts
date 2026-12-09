/** Texto → voz con la síntesis del navegador (gratuita, funciona sin conexión en la mayoría). */
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text: string, onEnd: () => void): void {
  if (!canSpeak()) return onEnd();
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[«»]/g, ''));
  u.lang = 'es-ES';
  const v = window.speechSynthesis.getVoices().find((x) => x.lang.startsWith('es'));
  if (v) u.voice = v;
  u.onend = onEnd; u.onerror = onEnd;
  window.speechSynthesis.speak(u);
}

export const stopSpeaking = () => { if (canSpeak()) window.speechSynthesis.cancel(); };
