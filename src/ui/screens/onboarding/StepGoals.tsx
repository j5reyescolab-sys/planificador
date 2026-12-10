import { useProfile } from '../../../state/useProfile';
import { GoalEditor } from '../../components/GoalEditor';
import { GoalFit } from '../../components/GoalFit';
import { upsert, type StepProps } from './draft';

export function StepGoals({ draft, set }: StepProps) {
  const { categories } = useProfile();
  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-500">
        ¿Cuánto tiempo quieres dedicar a cada cosa? Marca lo imprescindible y lo que no se
        debe mover nunca (por ejemplo, entrenar).
      </p>
      <GoalFit profile={draft.profile} fixed={draft.fixed} goals={draft.goals}
        categories={categories} onApply={(goals) => set({ ...draft, goals })} />
      <GoalEditor goals={draft.goals} categories={categories}
        onSave={(g) => set({ ...draft, goals: upsert(draft.goals, g) })}
        onRemove={(id) => set({ ...draft, goals: draft.goals.filter((g) => g.id !== id) })} />
    </div>
  );
}
