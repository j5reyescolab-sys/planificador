import { useProfile } from '../../../state/useProfile';
import { Section } from '../../components/ui';
import { FixedList } from '../../components/FixedList';

/** Trabajo, clases y demás horarios que no se pueden mover. */
export function FixedSection() {
  const { fixed, categories, saveFixed, removeFixed } = useProfile();
  return (
    <Section title="Horarios fijos" hint="Trabajo, clases o compromisos que no se mueven.">
      <FixedList fixed={fixed} categories={categories}
        onSave={(f) => void saveFixed(f)} onRemove={(id) => void removeFixed(id)} />
    </Section>
  );
}
