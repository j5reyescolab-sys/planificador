import { useProfile } from '../../../state/useProfile';
import { weekCapacity } from '../../../domain/availability';
import { checkFeasibility } from '../../../domain/feasibility';
import { Section } from '../../components/ui';
import { GoalEditor } from '../../components/GoalEditor';
import { FeasibilityBanner } from '../../components/FeasibilityBanner';

export function GoalsSection() {
  const { profile, fixed, goals, categories, saveGoal, removeGoal } = useProfile();
  if (!profile) return null;
  const f = checkFeasibility(profile, weekCapacity(profile, fixed), goals, categories);
  return (
    <Section title="Objetivos" hint="Cuánto tiempo quieres dedicar a cada cosa.">
      <FeasibilityBanner f={f} goals={goals} />
      <GoalEditor goals={goals} categories={categories}
        onSave={(g) => void saveGoal(g)} onRemove={(id) => void removeGoal(id)} />
    </Section>
  );
}
