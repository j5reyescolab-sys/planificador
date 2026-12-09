import { useState } from 'react';
import { addDaysISO, formatHours, fromISO, toISO, weekStartISO } from '../../../domain/time';
import { hoursByCategory } from '../../../domain/stats';
import type { Category, PlanBlock } from '../../../domain/types';
import { Segmented } from '../../components/ui';

type Range = 'week' | 'month';

/** Horas por categoría (trabajo, proyectos, deporte, ocio, descanso): hechas sobre planificadas. */
export function HoursByCategory({ blocks, cats, today }: {
  blocks: PlanBlock[]; cats: Category[]; today: string;
}) {
  const [range, setRange] = useState<Range>('week');
  const d = fromISO(today);
  const from = range === 'week' ? weekStartISO(d) : toISO(new Date(d.getFullYear(), d.getMonth(), 1));
  const to = range === 'week' ? addDaysISO(from, 6)
    : toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  const rows = hoursByCategory(blocks, cats, from, to);
  const max = Math.max(1, ...rows.map((r) => r.plannedMin));
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800
      dark:bg-stone-900/60">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Horas por categoría</h2>
        <Segmented value={range} onChange={setRange}
          options={[['week', 'Semana'], ['month', 'Mes']]} />
      </div>
      {rows.length === 0 && <p className="text-xs text-stone-500">Aún no hay horas planificadas.</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="text-xs">
            <div className="mb-0.5 flex justify-between">
              <span>{r.icon} {r.name}</span>
              <span className="tabular-nums text-stone-500">
                {formatHours(r.doneMin)} / {formatHours(r.plannedMin)}
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-stone-100 dark:bg-stone-800">
              <div className="absolute inset-y-0 left-0 rounded-full opacity-30"
                style={{ width: `${(r.plannedMin / max) * 100}%`, background: r.color }} />
              <div className="absolute inset-y-0 left-0 rounded-full"
                style={{ width: `${(r.doneMin / max) * 100}%`, background: r.color }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-stone-500">
        Color fuerte = confirmado como hecho · claro = planificado.
      </p>
    </section>
  );
}
