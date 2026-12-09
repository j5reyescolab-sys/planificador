import { formatHours } from '../../../domain/time';
import { goalProgress } from '../../../domain/calendar';
import type { Category, Goal, PlanBlock } from '../../../domain/types';

const pct = (a: number, b: number) => Math.min(100, (a / b) * 100);

/** Objetivos semanales: sesiones hechas y planificadas frente a la meta. */
export function WeekGoals({ blocks, goals, categories }: {
  blocks: PlanBlock[]; goals: Goal[]; categories: Category[];
}) {
  const rows = goalProgress(blocks, goals);
  if (!rows.length) return null;
  return (
    <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800
      dark:bg-stone-900/60">
      <h2 className="mb-3 text-sm font-semibold">Objetivos de la semana</h2>
      <div className="space-y-2.5">
        {rows.map(({ goal, planned, done, target }) => {
          const color = categories.find((c) => c.id === goal.categoryId)?.color ?? '#999';
          return (
            <div key={goal.id} className="text-xs">
              <div className="mb-1 flex justify-between">
                <span>{goal.title}</span>
                <span className="text-stone-500">
                  {done} hechas · {planned} planificadas de {target}
                  {' '}({formatHours(goal.minutesPerSession)})
                </span>
              </div>
              <div className="relative h-1.5 rounded-full bg-stone-100 dark:bg-stone-800">
                <div className="absolute h-full rounded-full opacity-40"
                  style={{ width: `${pct(planned, target)}%`, background: color }} />
                <div className="absolute h-full rounded-full"
                  style={{ width: `${pct(done, target)}%`, background: color }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
