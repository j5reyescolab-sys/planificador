import { weekCapacity } from '../../domain/availability';
import { checkFeasibility } from '../../domain/feasibility';
import { reduceGoals } from '../../domain/relax';
import { toISO, weekStartISO, fromISO } from '../../domain/time';
import type { Category, FixedSchedule, Goal, UserProfile } from '../../domain/types';
import { FeasibilityBanner } from './FeasibilityBanner';
import { Button } from './ui';

/**
 * ¿Caben tus objetivos? Si no, no bloquea: explica qué recortaría la app (de menos a más
 * prioritario) y deja aplicarlo con un botón o seguir y ajustarlo tú.
 */
export function GoalFit({ profile, fixed, goals, categories, onApply }: {
  profile: UserProfile; fixed: FixedSchedule[]; goals: Goal[]; categories: Category[];
  onApply: (goals: Goal[]) => void;
}) {
  const f = checkFeasibility(profile, weekCapacity(profile, fixed), goals, categories);
  if (f.ok) return <FeasibilityBanner f={f} goals={goals} />;
  const weekStart = weekStartISO(fromISO(toISO(new Date())));
  const r = reduceGoals({ profile, fixed, goals, tasks: [], events: [], categories, weekStart,
    now: { date: weekStart, minute: 0 }, keep: [] }, categories);
  return (
    <div className="space-y-2">
      <FeasibilityBanner f={f} goals={goals} />
      <div className="rounded-xl bg-sky-50 p-3 text-sm text-sky-900 dark:bg-sky-950
        dark:text-sky-100">
        <p className="font-medium">Esto es lo que haría yo</p>
        <p className="text-xs">Recorto primero lo menos prioritario (lo que no es imprescindible),
          luego lo imprescindible, y lo «no mover» solo si no queda otra:</p>
        <ul className="my-1 list-disc pl-5 text-xs">
          {r.notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
        <Button onClick={() => onApply(r.goals)}>Ajustar por mí</Button>
        <p className="mt-1 text-[11px] opacity-70">
          Puedes seguir sin ajustar: el plan semanal se recortará solo igualmente.
        </p>
      </div>
    </div>
  );
}
