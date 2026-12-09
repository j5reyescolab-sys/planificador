import { formatHours, fromISO } from '../../domain/time';
import type { Draft, Message } from '../../assistant/types';
import { useAssistant } from '../../state/useAssistant';

const step = (d: Draft, delta: number) => Math.max(5, Math.min(720, d.durationMin + delta));

/** Tareas detectadas: se pueden corregir o quitar antes de aceptarlas. */
export function DraftCard({ m }: { m: Message }) {
  const { editDraft, dropDraft, decide } = useAssistant();
  if (m.card?.kind !== 'drafts') return null;
  const c = m.card;
  const open = c.status === 'open';
  return (
    <div className="mt-2 space-y-2 rounded-xl border border-stone-200 bg-white p-2
      dark:border-stone-700 dark:bg-stone-900">
      {c.drafts.map((d) => (
        <div key={d.key} className="flex items-center gap-2 text-sm">
          <input aria-label="Título" disabled={!open} value={d.title}
            onChange={(e) => editDraft(m.id, d.key, { title: e.target.value })}
            className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1
              hover:border-stone-300 disabled:opacity-70 dark:hover:border-stone-600" />
          <button type="button" disabled={!open} aria-label="Menos tiempo"
            onClick={() => editDraft(m.id, d.key, { durationMin: step(d, -15) })}
            className="h-6 w-6 rounded bg-stone-100 dark:bg-stone-800">−</button>
          <span className="w-12 text-center text-xs tabular-nums">{formatHours(d.durationMin)}</span>
          <button type="button" disabled={!open} aria-label="Más tiempo"
            onClick={() => editDraft(m.id, d.key, { durationMin: step(d, 15) })}
            className="h-6 w-6 rounded bg-stone-100 dark:bg-stone-800">+</button>
          {open && <button type="button" aria-label={`Quitar ${d.title}`}
            onClick={() => dropDraft(m.id, d.key)} className="text-stone-400">✕</button>}
        </div>
      ))}
      {c.limits.map((l) => (
        <p key={l.date} className="text-xs text-stone-500">
          ⏱ {fromISO(l.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}: terminar de trabajar antes de las {l.time}
        </p>
      ))}
      {open ? (
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={() => void decide(m.id, true)}
            className="flex-1 rounded-lg bg-sky-600 py-1.5 text-sm font-medium text-white">
            Añadir {c.drafts.length || ''}
          </button>
          <button type="button" onClick={() => void decide(m.id, false)}
            className="rounded-lg bg-stone-100 px-3 text-sm dark:bg-stone-800">Descartar</button>
        </div>
      ) : (
        <p className="text-xs text-stone-500">{c.status === 'done' ? '✓ Añadidas' : 'Descartadas'}</p>
      )}
    </div>
  );
}
