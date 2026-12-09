import { useProfile } from '../../../state/useProfile';
import { GoalEditor } from '../../components/GoalEditor';
import { FeasibilityBanner } from '../../components/FeasibilityBanner';
import type { Feasibility } from '../../../domain/feasibility';
import { upsert, type StepProps } from './draft';

export function StepGoals({ draft, set, feasibility }: StepProps & { feasibility: Feasibility }) {
  const { categories } = useProfile();
  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-500">
        ¿Cuánto tiempo quieres dedicar a cada cosa? Marca lo imprescindible y lo que no se
        debe mover nunca (por ejemplo, entrenar).
      </p>
      <FeasibilityBanner f={feasibility} goals={draft.goals} />
      <GoalEditor goals={draft.goals} categories={categories}
        onSave={(g) => set({ ...draft, goals: upsert(draft.goals, g) })}
        onRemove={(id) => set({ ...draft, goals: draft.goals.filter((g) => g.id !== id) })} />
    </div>
  );
}
