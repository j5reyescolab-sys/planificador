import { useProfile } from '../../../state/useProfile';
import { usePlan } from '../../../state/usePlan';
import { useProposals } from '../../../state/useProposals';
import { explainPlan } from '../../../domain/explain';
import { Button } from '../../components/ui';

/** «¿Por qué este plan?»: razones de cada objetivo y consejos para trabajar mejor. */
export function WhyPlan() {
  const { profile, goals, categories, saveGoal } = useProfile();
  const blocks = usePlan((s) => s.blocks);
  const propose = useProposals((s) => s.propose);
  if (!profile) return null;
  const items = explainPlan(goals, categories, profile, blocks);
  if (!items.length) return null;
  const apply = async (goalId: string, a: { minutesPerSession: number; sessionsPerWeek: number }) => {
    const g = goals.find((x) => x.id === goalId);
    if (!g) return;
    await saveGoal({ ...g, ...a });
    await propose({ reason: `«${g.title}»: ${a.sessionsPerWeek} × ${a.minutesPerSession} min`,
      origin: 'user' });
  };
  return (
    <details className="mb-5">
      <summary className="cursor-pointer text-sm text-stone-500">¿Por qué este plan?</summary>
      <div className="mt-3 space-y-3">
        {items.map((i) => (
          <section key={i.goalId ?? i.title} className="rounded-xl border border-stone-200 p-3
            text-sm dark:border-stone-800">
            <h3 className="font-medium">{i.title}</h3>
            {i.why.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-stone-600
                dark:text-stone-300">
                {i.why.map((w) => <li key={w}>{w}</li>)}
              </ul>
            )}
            {i.tip && (
              <div className="mt-2 rounded-lg bg-sky-50 p-2 text-xs text-sky-900
                dark:bg-sky-950 dark:text-sky-100">
                💡 {i.tip.text}
                {i.tip.apply && i.goalId && (
                  <div className="mt-2">
                    <Button onClick={() => void apply(i.goalId!, i.tip!.apply!)}>
                      Aplicar este formato
                    </Button>
                  </div>
                )}
              </div>
            )}
          </section>
        ))}
        <p className="text-[11px] text-stone-400">
          Son criterios generales (concentración, descanso, espaciado), no una verdad absoluta:
          pruébalo un par de semanas y ajusta a cómo rindes tú.
        </p>
      </div>
    </details>
  );
}
