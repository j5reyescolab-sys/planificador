import { useState } from 'react';
import { labelOf } from '../../domain/blockLabel';
import { fromISO, toISO } from '../../domain/time';
import { useCheckins } from '../hooks/useCheckins';

/** Pregunta «¿lo has hecho?» por lo último que terminó. ✓ verde / ✗ rojo. */
export function CheckinBanner() {
  const { due, ctx, answer } = useCheckins();
  const [snoozed, setSnoozed] = useState<Set<string>>(new Set());
  const g = due.find((x) => !snoozed.has(x.key));
  if (!g || !ctx) return null;
  const today = g.date === toISO(new Date());
  const when = today ? `hoy ${g.start}–${g.end}`
    : `${fromISO(g.date).toLocaleDateString('es-ES', { weekday: 'long' })} ${g.start}`;
  const btn = 'flex-1 rounded-lg py-2 text-sm font-semibold text-white';
  return (
    <div role="alertdialog" aria-label="Confirmar actividad"
      className="fixed inset-x-2 bottom-20 z-20 mx-auto max-w-md rounded-2xl border
        border-stone-200 bg-white p-4 shadow-xl md:bottom-6 dark:border-stone-700
        dark:bg-stone-900">
      <div className="text-xs text-stone-500">
        {due.length > 1 ? `${due.length} por confirmar · ` : ''}{when}
      </div>
      <div className="mb-3 text-base font-medium">¿Has hecho «{labelOf(g.first, ctx)}»?</div>
      <div className="flex gap-2">
        <button type="button" className={`${btn} bg-green-600`}
          onClick={() => void answer(g.ids, 'done')}>✓ Sí</button>
        <button type="button" className={`${btn} bg-red-600`}
          onClick={() => void answer(g.ids, 'skipped')}>✗ No</button>
        <button type="button" className="px-3 text-xs text-stone-500"
          onClick={() => setSnoozed(new Set(snoozed).add(g.key))}>Luego</button>
      </div>
    </div>
  );
}
