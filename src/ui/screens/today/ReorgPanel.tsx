import { useState } from 'react';
import { useProfile } from '../../../state/useProfile';
import { usePlan } from '../../../state/usePlan';
import { useProposals } from '../../../state/useProposals';
import { newId } from '../../../domain/ids';
import { reorgSignals } from '../../../domain/reorgSignals';
import { fromISO, toHHMM, toISO, weekdayOf, WEEKDAYS } from '../../../domain/time';
import { Button } from '../../components/ui';
import { EventForm } from './EventForm';

const LOST = [[30, '30 min'], [60, '1 h'], [120, '2 h'], [180, '3 h']] as const;

/** Reorganizar: sugerencias automáticas y las tres situaciones típicas (tiempo, imprevisto). */
export function ReorgPanel() {
  const { profile, fixed, categories } = useProfile();
  const { blocks, tasks } = usePlan();
  const propose = useProposals((s) => s.propose);
  const [mode, setMode] = useState<'' | 'lost' | 'event'>('');
  if (!profile) return null;
  const d = new Date();
  const today = toISO(d);
  const sig = reorgSignals(blocks, tasks, profile, fixed, today);

  const lose = (min: number) => {
    const start = Math.floor((d.getHours() * 60 + d.getMinutes()) / 5) * 5;
    const rest = categories.find((c) => c.kind === 'rest') ?? categories[0];
    setMode('');
    void propose({ reason: `He perdido ${min >= 60 ? `${min / 60} h` : `${min} min`}`,
      origin: 'user', addEvents: [{ id: newId('ev'), title: 'Tiempo perdido',
        categoryId: rest.id, date: today, start: toHHMM(start),
        end: toHHMM(Math.min(start + min, 1440)) }] });
  };
  const reasons = [
    sig.missed && `${sig.missed} sesión${sig.missed > 1 ? 'es' : ''} sin hacer`,
    sig.overdue && `${sig.overdue} tarea${sig.overdue > 1 ? 's vencidas' : ' vencida'}`,
    sig.overloaded.length && `${sig.overloaded.map((x) => WEEKDAYS[weekdayOf(fromISO(x))])
      .join(', ')} muy cargado`,
  ].filter(Boolean).join(' · ');
  const chip = 'rounded-full border border-stone-300 px-3 py-1 text-xs hover:bg-stone-100 '
    + 'dark:border-stone-700 dark:hover:bg-stone-800';

  return (
    <div className="mb-5">
      {sig.any && (
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm
          text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <span className="flex-1">Conviene reorganizar: {reasons}.</span>
          <Button onClick={() => void propose({ reason: `Reorganizar: ${reasons}`,
            origin: 'engine' })}>Proponer cambios</Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={chip}
          onClick={() => setMode(mode === 'lost' ? '' : 'lost')}>
          ⏳ He perdido tiempo
        </button>
        <button type="button" className={chip}
          onClick={() => setMode(mode === 'event' ? '' : 'event')}>
          📌 Compromiso inesperado
        </button>
      </div>
      {mode === 'lost' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-stone-500">Desde ahora, durante:</span>
          {LOST.map(([min, label]) => (
            <button key={min} type="button" className={chip} onClick={() => lose(min)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {mode === 'event' && (
        <div className="mt-3">
          <EventForm categories={categories} onCancel={() => setMode('')}
            onSubmit={(e) => {
              setMode('');
              void propose({ reason: `Compromiso: ${e.title}`, origin: 'user', addEvents: [e] });
            }} />
        </div>
      )}
    </div>
  );
}
