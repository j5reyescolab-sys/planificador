import { useState } from 'react';
import { PRIORITIES, PRIORITY_KEYS } from '../../../domain/priorities';
import { describeRecurrence } from '../../../domain/recurrence';
import { Task, type Category, type Recurrence } from '../../../domain/types';
import { Button, DayPicker, Field } from '../../components/ui';

const FREQ: Array<[string, Recurrence | undefined]> = [
  ['No se repite', undefined],
  ['Cada día', { freq: 'daily', interval: 1 }],
  ['Cada semana', { freq: 'weekly', interval: 1 }],
  ['Cada mes', { freq: 'monthly', interval: 1 }],
];

/** Edición completa de una tarea. */
export function TaskForm({ task, categories, onSave, onCancel }: {
  task: Task; categories: Category[]; onSave: (t: Task) => void; onCancel: () => void;
}) {
  const [d, setD] = useState(task);
  const [error, setError] = useState('');
  const set = (patch: Partial<Task>) => setD({ ...d, ...patch });
  const rec = d.recurrence;
  const submit = () => {
    const r = Task.safeParse(d);
    if (!r.success) return setError('Revisa el nombre y la duración (mínimo 5 min).');
    onSave(r.data);
  };
  const recKey = rec ? (rec.freq === 'weekly' && rec.byWeekday?.length ? 'días' : rec.freq) : '';
  return (
    <form className="space-y-3 rounded-xl bg-stone-50 p-3 dark:bg-stone-800/50"
      onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <input className="w-full" value={d.title} aria-label="Nombre"
        onChange={(e) => set({ title: e.target.value })} />
      <textarea className="w-full rounded-lg border border-stone-200 bg-white p-2 text-sm
        dark:border-stone-700 dark:bg-stone-900" rows={2} placeholder="Descripción (opcional)"
        value={d.description ?? ''}
        onChange={(e) => set({ description: e.target.value || undefined })} />
      <Field label="Categoría">
        <select value={d.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
      </Field>
      <Field label="Prioridad">
        <select value={d.priority}
          onChange={(e) => set({ priority: +e.target.value as Task['priority'] })}>
          {PRIORITY_KEYS.map((p) => <option key={p} value={p}>{PRIORITIES[p].label}</option>)}
        </select>
      </Field>
      <Field label="Fecha límite">
        <span className="flex gap-1">
          <input type="date" value={d.deadline ?? ''}
            onChange={(e) => set({ deadline: e.target.value || undefined })} />
          {d.deadline && (
            <Button variant="ghost" onClick={() => set({ deadline: undefined })}>✕</Button>
          )}
        </span>
      </Field>
      <Field label="Duración (min)">
        <input type="number" min={5} step={5} className="w-24" value={d.durationMin}
          onChange={(e) => set({ durationMin: Math.max(0, +e.target.value) })} />
      </Field>
      <Field label="Repetir">
        <select value={recKey} aria-label="Repetir" onChange={(e) => {
          const k = e.target.value;
          set({ recurrence: k === 'días' ? { freq: 'weekly', interval: 1, byWeekday: [0] }
            : FREQ.find(([, v]) => v?.freq === k)?.[1] });
        }}>
          {FREQ.map(([label, v]) => <option key={label} value={v?.freq ?? ''}>{label}</option>)}
          <option value="días">Días concretos…</option>
        </select>
      </Field>
      {rec?.freq === 'weekly' && rec.byWeekday && (
        <DayPicker value={rec.byWeekday}
          onChange={(byWeekday) => set({ recurrence: { ...rec, byWeekday } })} />
      )}
      {rec && <p className="text-xs text-stone-500">{describeRecurrence(rec)}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Guardar</Button>
      </div>
    </form>
  );
}
