import { useState } from 'react';
import { FixedSchedule, type Category } from '../../domain/types';
import { Button, DayPicker, Field } from './ui';

/** Formulario de un horario fijo. No guarda: devuelve el resultado validado. */
export function FixedForm({ initial, categories, onSave, onCancel }: {
  initial: FixedSchedule; categories: Category[];
  onSave: (f: FixedSchedule) => void; onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const submit = () => {
    const r = FixedSchedule.safeParse(draft);
    if (!r.success) return setError('Revisa el nombre y elige al menos un día.');
    onSave(r.data);
  };
  return (
    <form className="space-y-3 rounded-xl bg-stone-50 p-3 dark:bg-stone-800/50"
      onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <input className="w-full" placeholder="Ej.: Trabajo en la oficina" autoFocus
        value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
      <Field label="Categoría">
        <select value={draft.categoryId}
          onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <DayPicker value={draft.days} onChange={(days) => setDraft({ ...draft, days })} />
      <Field label="Desde / hasta">
        <span className="flex gap-2">
          <input type="time" value={draft.start}
            onChange={(e) => e.target.value && setDraft({ ...draft, start: e.target.value })} />
          <input type="time" value={draft.end}
            onChange={(e) => e.target.value && setDraft({ ...draft, end: e.target.value })} />
        </span>
      </Field>
      <Field label="Trayecto (min, cada sentido)">
        <input type="number" min={0} step={5} className="w-20" value={draft.commuteMin}
          onChange={(e) => setDraft({ ...draft, commuteMin: Math.max(0, +e.target.value) })} />
      </Field>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}
