import { useProfile } from '../../../state/useProfile';
import { formatHours, sleepMin } from '../../../domain/time';
import { DayPicker, Field } from '../../components/ui';
import { MealsEditor } from '../../components/MealsEditor';
import { FixedList } from '../../components/FixedList';
import { upsert, type StepProps } from './draft';

export function StepSchedule({ draft, set }: StepProps) {
  const { categories } = useProfile();
  const p = draft.profile;
  const setP = (patch: Partial<typeof p>) => set({ ...draft, profile: { ...p, ...patch } });
  return (
    <div className="space-y-4">
      <Field label="Me despierto">
        <input type="time" value={p.wakeTime}
          onChange={(e) => e.target.value && setP({ wakeTime: e.target.value })} />
      </Field>
      <Field label="Me acuesto">
        <input type="time" value={p.sleepTime}
          onChange={(e) => e.target.value && setP({ sleepTime: e.target.value })} />
      </Field>
      <p className="text-xs text-stone-500">
        Duermes {formatHours(sleepMin(p.sleepTime, p.wakeTime))}. El sueño siempre se respeta.
      </p>
      <div>
        <div className="mb-1 text-sm font-medium">Comidas</div>
        <MealsEditor meals={p.meals} onChange={(meals) => setP({ meals })} />
      </div>
      <div className="text-sm">
        <div className="mb-1.5">Días de descanso</div>
        <DayPicker value={p.restDays} onChange={(restDays) => setP({ restDays })} />
      </div>
      <div>
        <div className="mb-1 text-sm font-medium">Horarios fijos</div>
        <p className="mb-2 text-xs text-stone-500">
          Trabajo, clases o lo que no puedes mover, con su trayecto.
        </p>
        <FixedList fixed={draft.fixed} categories={categories}
          onSave={(f) => set({ ...draft, fixed: upsert(draft.fixed, f) })}
          onRemove={(id) => set({ ...draft, fixed: draft.fixed.filter((f) => f.id !== id) })} />
      </div>
    </div>
  );
}
