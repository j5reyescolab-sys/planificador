/** Voz → texto con la API del navegador (gratuita). Solo escucha mientras está activa. */
interface Alt { transcript: string }
interface Res { isFinal: boolean; 0: Alt }
interface RecEvent { resultIndex: number; results: ArrayLike<Res> }
interface Rec {
  lang: string; interimResults: boolean; continuous: boolean;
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

export interface Session { stop: () => void; cancel: () => void }
export interface Handlers {
  onText: (text: string, final: boolean) => void;
  onEnd: (finalText: string) => void;
  onError: (code: string) => void;
}

export function startRecognizing(h: Handlers): Session | null {
  const C = ctor();
  if (!C) return null;
  const r = new C();
  r.lang = 'es-ES'; r.interimResults = true; r.continuous = false;
  let finalText = '';
  let cancelled = false;
  r.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalText += `${t} `; else interim += t;
    }
    h.onText((finalText + interim).trim(), !interim);
  };
  r.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') h.onError(e.error); };
  r.onend = () => { if (!cancelled) h.onEnd(finalText.trim()); };
  r.start();
  return { stop: () => r.stop(), cancel: () => { cancelled = true; r.abort(); } };
}
