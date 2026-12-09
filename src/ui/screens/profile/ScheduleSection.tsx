import { useProfile } from '../../../state/useProfile';
import { formatHours, sleepMin } from '../../../domain/time';
import { DayPicker, Field, Section } from '../../components/ui';
import { MealsEditor } from '../../components/MealsEditor';

export function ScheduleSection() {
  const { profile, updateProfile } = useProfile();
  if (!profile) return null;
  const sleep = sleepMin(profile.sleepTime, profile.wakeTime);
  return (
    <Section title="Sueño y rutina" hint={`Duermes ${formatHours(sleep)} por noche.`}>
      <Field label="Me despierto">
        <input type="time" value={profile.wakeTime}
          onChange={(e) => e.target.value && void updateProfile({ wakeTime: e.target.value })} />
      </Field>
      <Field label="Me acuesto">
        <input type="time" value={profile.sleepTime}
          onChange={(e) => e.target.value && void updateProfile({ sleepTime: e.target.value })} />
      </Field>
      {sleep < 7 * 60 && (
        <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800
          dark:bg-amber-950 dark:text-amber-200">
          Menos de 7 h de sueño. Descansar también es productivo.
        </p>
      )}
      <MealsEditor meals={profile.meals} onChange={(meals) => void updateProfile({ meals })} />
      <div className="text-sm">
        <div className="mb-1.5 text-stone-600 dark:text-stone-300">Días de descanso</div>
        <DayPicker value={profile.restDays}
          onChange={(restDays) => void updateProfile({ restDays })} />
      </div>
    </Section>
  );
}
