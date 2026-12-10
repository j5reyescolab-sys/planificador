/** Voz → texto con la API del navegador (gratuita). Solo escucha mientras está activa. */
interface Alt { transcript: string }
interface Res { isFinal: boolean; 0: Alt }
interface RecEvent { resultIndex: number; results: ArrayLike<Res> }
interface Rec {
  lang: string; interimResults: boolean; continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((e: RecEvent) => void) | null; onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void; stop: () => void; abort: () => void;
}
type Ctor = new () => Rec;

const ctor = (): Ctor | undefined => {
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const canRecognize = () => typeof window !== 'undefined' && !!ctor();

/** Silencio tras el que se da por terminada la frase (te deja pensar entre palabras). */
export const SILENCE_MS = 2500;
/** Si en todo este tiempo no dices nada, se corta sola. */
export const NO_SPEECH_MS = 8000;
const MAX_MS = 60_000;

export interface Session { stop: () => void; cancel: () => void }
export interface Handlers {
  onStart: () => void;
  onText: (text: string, final: boolean) => void;
  onEnd: (finalText: string) => void;
  onError: (code: string) => void;
}

export function startRecognizing(h: Handlers): Session | null {
  const C = ctor();
  if (!C) return null;
  const r = new C();
  r.lang = 'es-ES'; r.interimResults = true; r.continuous = true;
  let finalText = '';
  let cancelled = false;
  let spoke = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const wait = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => r.stop(), ms); };
  const max = setTimeout(() => r.stop(), MAX_MS);
  const clear = () => { clearTimeout(timer); clearTimeout(max); };
  r.onstart = () => { wait(NO_SPEECH_MS); h.onStart(); };
  r.onresult = (e) => {
    spoke = true;
    wait(SILENCE_MS);
    finalText = '';
    let interim = '';
    for (let i = 0; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalText += `${t} `; else interim += t;
    }
    h.onText((finalText + interim).trim(), !interim);
  };
  r.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') h.onError(e.error); };
  r.onend = () => { clear(); if (!cancelled) h.onEnd(spoke ? finalText.trim() : ''); };
  try { r.start(); } catch { clear(); h.onError('start'); return null; }
  return { stop: () => r.stop(), cancel: () => { cancelled = true; clear(); r.abort(); } };
}
