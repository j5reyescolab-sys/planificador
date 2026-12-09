import { useState } from 'react';
import { newId } from '../../../domain/ids';
import { toISO } from '../../../domain/time';
import { CalendarEvent, type Category } from '../../../domain/types';
import { Button, Field } from '../../components/ui';

/** Compromiso inesperado: título, día y horas. Devuelve el evento validado. */
export function EventForm({ categories, onSubmit, onCancel }: {
  categories: Category[]; onSubmit: (e: CalendarEvent) => void; onCancel: () => void;
}) {
  const [d, setD] = useState({ title: '', date: toISO(new Date()), start: '17:00', end: '18:00',
    categoryId: categories.find((c) => c.kind === 'social')?.id ?? categories[0].id });
  const [error, setError] = useState('');
  const submit = () => {
    const r = CalendarEvent.safeParse({ ...d, id: newId('ev') });
    if (!r.success || d.end <= d.start) {
      return setError('Pon un nombre y una hora de fin posterior a la de inicio.');
    }
    onSubmit(r.data);
  };
  return (
    <form className="mb-5 space-y-3 rounded-xl bg-stone-50 p-3 dark:bg-stone-800/50"
      onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <input className="w-full" placeholder="Ej.: Cita con el médico" autoFocus value={d.title}
        onChange={(e) => setD({ ...d, title: e.target.value })} aria-label="Compromiso" />
      <Field label="Día">
        <input type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} />
      </Field>
      <Field label="Desde / hasta">
        <span className="flex gap-2">
          <input type="time" value={d.start}
            onChange={(e) => e.target.value && setD({ ...d, start: e.target.value })} />
          <input type="time" value={d.end}
            onChange={(e) => e.target.value && setD({ ...d, end: e.target.value })} />
        </span>
      </Field>
      <Field label="Categoría">
        <select value={d.categoryId} onChange={(e) => setD({ ...d, categoryId: e.target.value })}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
      </Field>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button type="submit">Ver cómo queda</Button>
      </div>
    </form>
  );
}
