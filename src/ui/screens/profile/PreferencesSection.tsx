import { useProfile } from '../../../state/useProfile';
import { Field, Section, Segmented } from '../../components/ui';

export function PreferencesSection() {
  const { profile, updateProfile } = useProfile();
  if (!profile) return null;
  return (
    <Section title="Preferencias" hint="El motor de planificación usa estas respuestas.">
      <Field label="Soy más productivo por la">
        <Segmented value={profile.chronotype}
          options={[['morning', 'Mañana'], ['neutral', 'Igual'], ['evening', 'Tarde']]}
          onChange={(chronotype) => void updateProfile({ chronotype })} />
      </Field>
      <Field label="Prefiero bloques">
        <Segmented value={profile.blockStyle}
          options={[['long', 'Largos (90 min)'], ['short', 'Cortos (45 min)']]}
          onChange={(blockStyle) => void updateProfile({ blockStyle })} />
      </Field>
      <Field label="Planificación">
        <Segmented value={profile.planningMode}
          options={[['flexible', 'Flexible'], ['strict', 'Estricta']]}
          onChange={(planningMode) => void updateProfile({ planningMode })} />
      </Field>
      <Field label={`Descanso entre actividades: ${profile.breakMin} min`}>
        <input type="range" min={0} max={30} step={5} value={profile.breakMin}
          onChange={(e) => void updateProfile({ breakMin: +e.target.value })} />
      </Field>
      <Field label={`Margen para imprevistos: ${profile.slackPercent} %`}>
        <input type="range" min={0} max={40} step={5} value={profile.slackPercent}
          onChange={(e) => void updateProfile({ slackPercent: +e.target.value })} />
      </Field>
    </Section>
  );
}
