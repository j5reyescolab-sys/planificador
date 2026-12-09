import { formatHours } from '../../domain/time';
import { newId } from '../../domain/ids';
import { goalWeeklyMin } from '../../domain/feasibility';
import type { Category, Goal } from '../../domain/types';
import { Stepper } from './Stepper';

/** Lista editable de objetivos (perfil y onboarding). */
export function GoalEditor({ goals, categories, onSave, onRemove }: {
  goals: Goal[]; categories: Category[];
  onSave: (g: Goal) => void; onRemove: (id: string) => void;
}) {
  const catOf = (id: string) => categories.find((c) => c.id === id);
  const add = (c: Category) => onSave({
    id: newId('goal'), title: c.name, categoryId: c.id, minutesPerSession: 60,
    sessionsPerWeek: 3, preferredWindow: 'any', essential: false, protected: false, active: true,
  });
  const chip = (on: boolean) => `rounded-full px-2 py-0.5 text-[11px] transition ${on
    ? 'bg-stone-800 text-white dark:bg-stone-200 dark:text-stone-900'
    : 'bg-stone-100 text-stone-500 dark:bg-stone-800'}`;
  return (
    <div className="space-y-3">
      {goals.map((g) => (
        <div key={g.id} className="rounded-xl border border-stone-200 p-3 dark:border-stone-800"
          style={{ borderLeft: `4px solid ${catOf(g.categoryId)?.color ?? '#ccc'}` }}>
          <div className="flex items-center gap-2">
            <span>{catOf(g.categoryId)?.icon}</span>
            <input className="flex-1 border-transparent bg-transparent px-1 font-medium"
              value={g.title} aria-label="Nombre del objetivo"
              onChange={(e) => onSave({ ...g, title: e.target.value || g.title })} />
            <button type="button" className="text-xs text-red-600" aria-label="Quitar"
              onClick={() => onRemove(g.id)}>✕</button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <Stepper label="minutos por sesión" value={g.minutesPerSession} min={15}
              max={480} step={15} format={(v) => formatHours(v)}
              onChange={(minutesPerSession) => onSave({ ...g, minutesPerSession })} />
            <Stepper label="días por semana" value={g.sessionsPerWeek} min={1} max={7} step={1}
              format={(v) => `${v} día${v > 1 ? 's' : ''}/sem`}
              onChange={(sessionsPerWeek) => onSave({ ...g, sessionsPerWeek })} />
            <span className="text-stone-500">= {formatHours(goalWeeklyMin(g))}/sem</span>
          </div>
          <div className="mt-2 flex gap-1.5">
            <button type="button" className={chip(g.essential)}
              onClick={() => onSave({ ...g, essential: !g.essential })}>Imprescindible</button>
            <button type="button" className={chip(g.protected)}
              onClick={() => onSave({ ...g, protected: !g.protected })}>No mover</button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5">
        {categories.filter((c) => !c.archived).map((c) => (
          <button key={c.id} type="button" onClick={() => add(c)}
            className="rounded-full border border-dashed border-stone-300 px-2.5 py-1 text-xs
              text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300
              dark:hover:bg-stone-800">
            + {c.icon} {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}
