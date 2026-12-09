import type { Meal } from '../../domain/types';
import { Field } from './ui';

/** Comidas de tu rutina: hora y duración. Se pueden cambiar un día suelto desde Hoy/Calendario. */
export function MealsEditor({ meals, onChange }: {
  meals: Meal[]; onChange: (m: Meal[]) => void;
}) {
  const set = (i: number, patch: Partial<Meal>) =>
    onChange(meals.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  return (
    <div className="space-y-2">
      {meals.map((m, i) => (
        <Field key={m.name} label={m.name}>
          <span className="flex gap-2">
            <input type="time" value={m.start} aria-label={`Hora de ${m.name}`}
              onChange={(e) => e.target.value && set(i, { start: e.target.value })} />
            <input type="number" min={5} step={5} className="w-20" value={m.durationMin}
              aria-label={`Minutos de ${m.name}`}
              onChange={(e) => set(i, { durationMin: Math.max(5, +e.target.value) })} />
          </span>
        </Field>
      ))}
      <p className="text-xs text-stone-500">
        Si comes en casa al volver del trabajo, pon la hora de después del trayecto. Si cae dentro
        de tu horario fijo, se entiende que comes ahí.
      </p>
    </div>
  );
}
