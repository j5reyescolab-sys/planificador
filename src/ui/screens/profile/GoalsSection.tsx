import { useProfile } from '../../../state/useProfile';
import { Section } from '../../components/ui';
import { GoalEditor } from '../../components/GoalEditor';
import { GoalFit } from '../../components/GoalFit';

export function GoalsSection() {
  const { profile, fixed, goals, categories, saveGoal, removeGoal } = useProfile();
  if (!profile) return null;
  return (
    <Section title="Objetivos" hint="Cuánto tiempo quieres dedicar a cada cosa.">
      <GoalFit profile={profile} fixed={fixed} goals={goals} categories={categories}
        onApply={(gs) => gs.forEach((g, i) => { if (g !== goals[i]) void saveGoal(g); })} />
      <GoalEditor goals={goals} categories={categories}
        onSave={(g) => void saveGoal(g)} onRemove={(id) => void removeGoal(id)} />
    </Section>
  );
}
