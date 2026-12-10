import { useEffect, useRef, useState } from 'react';
import { useProposals } from '../../state/useProposals';
import { useAssistant } from '../../state/useAssistant';
import { ProposalCard } from '../components/ProposalCard';
import { canRecognize } from '../../assistant/voice/recognizer';
import { Consent } from './Consent';
import { DraftCard } from './DraftCard';
import { Waveform } from './Waveform';

const LABEL = { idle: 'Listo', listening: 'Escuchando…', processing: 'Pensando…',
  speaking: 'Hablando…' } as const;

export function AssistantSheet() {
  const a = useAssistant();
  const { pending, accept, reject } = useProposals();
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }); }, [a.messages, a.transcript]);
  if (!a.open) return null;
  const listening = a.status === 'listening';
  const submit = (e: React.FormEvent) => { e.preventDefault(); void a.send(text); setText(''); };
  return (
    <div role="dialog" aria-label="Asistente" className="fixed inset-0 z-50 flex flex-col
      bg-stone-50 dark:bg-stone-950 md:inset-auto md:bottom-6 md:right-6 md:h-[36rem] md:w-96
      md:rounded-2xl md:border md:border-stone-200 md:shadow-2xl md:dark:border-stone-800">
      <header className="flex items-center gap-2 border-b border-stone-200 px-4 py-3
        dark:border-stone-800">
        <h2 className="flex-1 font-semibold">Asistente</h2>
        <span aria-live="polite" className="text-xs text-stone-500">{LABEL[a.status]}</span>
        <button type="button" aria-label="Silenciar voz" aria-pressed={a.muted}
          onClick={() => a.setMuted(!a.muted)}>{a.muted ? '🔇' : '🔊'}</button>
        <button type="button" aria-label="Cerrar asistente" onClick={() => a.setOpen(false)}>✕</button>
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {a.messages.map((m) => (
          <div key={m.id} className={m.from === 'user' ? 'text-right' : ''}>
            <div className={`inline-block max-w-[92%] rounded-2xl px-3 py-2 text-left text-sm
              ${m.from === 'user' ? 'bg-sky-600 text-white'
              : 'bg-white shadow-sm dark:bg-stone-900'}`}>{m.text}</div>
            <DraftCard m={m} />
            {m.card?.kind === 'proposal' && pending && (
              <div className="mt-2 text-left">
                <ProposalCard p={pending} onAccept={() => void accept()}
                  onReject={() => void reject()} />
              </div>
            )}
            {m.quick && m.id === a.messages[a.messages.length - 1].id && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {m.quick.map((q) => (
                  <button key={q} type="button" onClick={() => void a.quick(q)}
                    className="rounded-full border border-sky-300 px-2.5 py-1 text-xs text-sky-700
                      dark:border-sky-700 dark:text-sky-300">{q}</button>
                ))}
              </div>
            )}
          </div>
        ))}
        {listening && a.transcript && (
          <div className="text-right text-sm italic text-stone-500">«{a.transcript}»</div>
        )}
        {a.error && <p role="alert" className="text-xs text-red-600">{a.error}</p>}
        <div ref={end} />
      </div>
      {!a.consent && canRecognize() && <Consent />}
      <Waveform level={a.level} active={listening} />
      {listening && (
        <p className="text-center text-[11px] text-stone-500">
          Habla con calma: me callo tras unos segundos sin oírte.
        </p>
      )}
      <div className="flex items-center justify-center gap-3 pb-2">
        {listening ? (
          <>
            <button type="button" onClick={a.cancel} className="rounded-full bg-stone-200 px-3
              py-2 text-xs dark:bg-stone-800">Cancelar</button>
            <button type="button" aria-label="Terminar de hablar" onClick={a.finish}
              className="h-14 w-14 animate-pulse rounded-full bg-red-500 text-2xl text-white">■</button>
            <button type="button" onClick={() => void a.redo()} className="rounded-full
              bg-stone-200 px-3 py-2 text-xs dark:bg-stone-800">Repetir</button>
          </>
        ) : (
          <button type="button" aria-label="Hablar" disabled={!a.consent || !canRecognize()}
            onClick={() => void a.listen()} className="h-14 w-14 rounded-full bg-sky-600 text-2xl
              text-white disabled:opacity-40">🎤</button>
        )}
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-stone-200 p-3
        dark:border-stone-800">
        <input aria-label="Escribe al asistente" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="O escribe aquí…" className="min-w-0 flex-1 rounded-lg border
            border-stone-300 bg-transparent px-3 py-2 text-sm dark:border-stone-700" />
        <button type="submit" className="rounded-lg bg-stone-800 px-3 text-sm text-white
          dark:bg-stone-200 dark:text-stone-900">Enviar</button>
      </form>
      <label className="flex items-center gap-2 px-4 pb-3 text-xs text-stone-500">
        <input type="checkbox" checked={a.continuous}
          onChange={(e) => a.setContinuous(e.target.checked)} />
        Conversación continua (vuelvo a escuchar tras responder)
      </label>
    </div>
  );
}
