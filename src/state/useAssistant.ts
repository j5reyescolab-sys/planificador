import { create } from 'zustand';
import { newId } from '../domain/ids';
import { emptyContext, reply } from '../assistant/dialog';
import { execute, loadWorld } from '../assistant/run';
import type { Card, Context, Draft, Effect, Message } from '../assistant/types';
import { startMeter, type Meter } from '../assistant/voice/meter';
import { canRecognize, startRecognizing, type Session } from '../assistant/voice/recognizer';
import { speak, stopSpeaking } from '../assistant/voice/speaker';
import { useProposals } from './useProposals';

export type Status = 'idle' | 'listening' | 'processing' | 'speaking';
const CONSENT = 'planificador.voice.consent';
const GREETING = 'Hola, dime qué necesitas. Por ejemplo: «mañana tengo que enviar una factura '
  + 'y entrenar una hora».';

interface State {
  open: boolean; status: Status; messages: Message[]; transcript: string; level: number;
  ctx: Context; continuous: boolean; muted: boolean; consent: boolean; error: string | null;
  setOpen: (o: boolean) => void;
  /** Abre el asistente listo para que cuentes tu semana. */
  startWeek: () => void;
  send: (text: string) => Promise<void>;
  listen: () => Promise<void>;
  finish: () => void;
  cancel: () => void;
  redo: () => Promise<void>;
  setContinuous: (v: boolean) => void;
  setMuted: (v: boolean) => void;
  grantConsent: () => void;
  quick: (text: string) => Promise<void>;
  editDraft: (msgId: string, key: string, patch: Partial<Draft>) => void;
  dropDraft: (msgId: string, key: string) => void;
  decide: (msgId: string, accept: boolean) => Promise<void>;
}

let session: Session | null = null;
let meter: Meter | null = null;
let epoch = 0;
const stopAudio = () => {
  epoch++; session?.cancel(); session = null; meter?.stop(); meter = null;
};
const ERRORS: Record<string, string> = {
  'not-allowed': 'No tengo permiso para usar el micrófono. Actívalo en el candado de la barra de '
    + 'direcciones y vuelve a pulsar 🎤, o escribe.',
  'service-not-allowed': 'Este navegador no deja usar el reconocimiento de voz aquí. Prueba con '
    + 'Chrome o Edge, o escribe.',
  'audio-capture': 'No encuentro ningún micrófono conectado.',
  network: 'El reconocimiento de voz necesita internet (Chrome usa los servidores de Google).',
  'language-not-supported': 'Tu navegador no tiene reconocimiento de voz en español.',
};
const msg = (from: Message['from'], text: string, extra: Partial<Message> = {}): Message =>
  ({ id: newId('msg'), from, text, ...extra });

export const useAssistant = create<State>((set, get) => {
  const add = (m: Message) => set((s) => ({ messages: [...s.messages, m] }));
  const patchCard = (id: string, f: (c: Card) => Card) => set((s) => ({
    messages: s.messages.map((m) => (m.id === id && m.card ? { ...m, card: f(m.card) } : m)) }));

  /** Ejecuta una acción y, si cambia el calendario, enseña la propuesta para aceptar/rechazar. */
  async function run(effect: Effect) {
    try {
      const ids = await execute(effect);
      if (ids.length) set((s) => ({ ctx: { ...s.ctx, lastTaskIds: ids } }));
      const { pending, notice } = useProposals.getState();
      if (pending) add(msg('bot', 'Esto cambiaría en tu calendario:', { card: { kind: 'proposal' } }));
      else if (notice) {
        add(msg('bot', [notice.text, ...notice.suggestions.map((t) => `• ${t}`)].join('\n')));
      }
    } catch (e) {
      add(msg('bot', `No he podido hacerlo: ${e instanceof Error ? e.message : 'error'}.`));
    }
  }

  function say(text: string) {
    if (get().muted) return afterSpeech();
    set({ status: 'speaking' });
    speak(text, afterSpeech);
  }
  function afterSpeech() {
    set({ status: 'idle' });
    if (get().continuous && get().open) void get().listen();
  }

  return {
    open: false, status: 'idle', messages: [msg('bot', GREETING)], transcript: '', level: 0,
    ctx: emptyContext(), continuous: false, muted: false, error: null,
    consent: typeof localStorage !== 'undefined' && localStorage.getItem(CONSENT) === '1',
    setOpen(o) {
      if (!o) { stopAudio(); stopSpeaking(); set({ status: 'idle', transcript: '' }); }
      set({ open: o });
    },
    startWeek() {
      set((s) => ({ open: true, messages: [...s.messages, msg('bot', 'Cuéntame tu semana: qué '
        + 'compromisos tienes y cuándo. Por ejemplo: «Esta semana tengo trabajo el lunes y el '
        + 'martes de 9 a 15, el miércoles dentista a las 5 y el sábado viaje todo el día». '
        + 'Recoloco todo lo demás.', { quick: ['Esta semana tengo '] })] }));
    },
    async send(text) {
      const t = text.trim();
      if (!t) return;
      stopSpeaking();
      add(msg('user', t));
      set({ status: 'processing', transcript: '', error: null });
      const w = await loadWorld();
      const r = reply(t, w, get().ctx);
      set((s) => ({ ctx: { ...s.ctx, ...r.ctx,
        pending: r.pending === undefined ? s.ctx.pending : r.pending } }));
      add(msg('bot', r.text, { card: r.card, quick: r.quick }));
      if (r.effect) await run(r.effect);
      say(r.text);
    },
    async quick(text) { await get().send(text); },
    async listen() {
      if (!get().consent || get().status === 'listening') return;
      stopSpeaking(); stopAudio();
      const mine = epoch;
      set({ status: 'listening', transcript: '', error: null });
      session = startRecognizing({
        // El medidor de ondas arranca cuando ya hay micrófono; si falla, no pasa nada.
        onStart: () => {
          void startMeter((level) => set({ level })).then((m) => {
            if (mine === epoch && get().status === 'listening') meter = m; else m.stop();
          });
        },
        onText: (transcript) => { if (mine === epoch) set({ transcript }); },
        onEnd: (final) => {
          if (mine !== epoch) return;
          meter?.stop(); meter = null; session = null; set({ level: 0 });
          if (final) void get().send(final);
          else set({ status: 'idle', transcript: '', error: 'No te he oído. Pulsa 🎤 y habla.' });
        },
        onError: (code) => {
          if (mine !== epoch) return;
          stopAudio();
          set({ status: 'idle', transcript: '', level: 0,
            error: ERRORS[code] ?? `No he podido oírte (${code}). Prueba otra vez o escribe.` });
        },
      });
      if (!session && mine === epoch) {
        set({ status: 'idle', error: canRecognize() ? 'No he podido activar el micrófono. '
          + 'Revisa los permisos o escribe.' : 'Este navegador no reconoce voz. Escribe tu mensaje.' });
      }
    },
    finish() { session?.stop(); },
    cancel() { stopAudio(); stopSpeaking(); set({ status: 'idle', transcript: '', level: 0 }); },
    async redo() { stopAudio(); set({ status: 'idle' }); await get().listen(); },
    setContinuous: (v) => set({ continuous: v }),
    setMuted(v) { if (v) stopSpeaking(); set({ muted: v }); },
    grantConsent() { localStorage.setItem(CONSENT, '1'); set({ consent: true }); },
    editDraft: (id, key, patch) => patchCard(id, (c) => c.kind !== 'drafts' ? c
      : { ...c, drafts: c.drafts.map((d) => (d.key === key ? { ...d, ...patch } : d)) }),
    dropDraft: (id, key) => patchCard(id, (c) => c.kind !== 'drafts' ? c
      : { ...c, drafts: c.drafts.filter((d) => d.key !== key) }),
    async decide(id, accept) {
      const m = get().messages.find((x) => x.id === id);
      if (m?.card?.kind !== 'drafts' || m.card.status !== 'open') return;
      const c = m.card;
      patchCard(id, (x) => ({ ...x, status: accept ? 'done' : 'no' }) as Card);
      if (!accept || !c.drafts.length) return say('Vale, no he creado nada.');
      await run({ type: 'createTasks', drafts: c.drafts, limits: c.limits });
      say('Hecho. Mira la propuesta de calendario.');
    },
  };
});
