import { useState } from 'react';
import { useProfile } from '../../../state/useProfile';
import { WEEKDAYS } from '../../../domain/time';
import { newId } from '../../../domain/ids';
import { FixedSchedule } from '../../../domain/types';
import { Button, DayPicker, Field, Section } from '../../components/ui';

type Draft = FixedSchedule;

const blank = (categoryId: string): Draft => ({
  id: newId('fix'), title: '', categoryId, days: [0, 1, 2, 3, 4],
  start: '09:00', end: '17:00', commuteMin: 0,
});

/** Trabajo, clases y demás horarios que no se pueden mover. */
export function FixedSection() {
  const { fixed, categories, saveFixed, removeFixed } = useProfile();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState('');
  const catOf = (id: string) => categories.find((c) => c.id === id);

  const submit = async () => {
    if (!draft) return;
    const r = FixedSchedule.safeParse(draft);
    if (!r.success) return setError('Revisa el nombre y elige al menos un día.');
    await saveFixed(r.data);
    setDraft(null);
    setError('');
  };

  return (
    <Section title="Horarios fijos" hint="Trabajo, clases o compromisos que no se mueven.">
      {fixed.map((f) => (
        <div key={f.id} className="flex items-center gap-3 text-sm">
          <span className="h-8 w-1.5 rounded-full"
            style={{ background: catOf(f.categoryId)?.color }} />
          <div className="flex-1">
            <div className="font-medium">{f.title}</div>
            <div className="text-xs text-stone-500">
              {f.days.map((d) => WEEKDAYS[d]).join(' · ')} · {f.start}–{f.end}
              {f.commuteMin > 0 && ` · ${f.commuteMin} min de trayecto`}
            </div>
          </div>
          <Button variant="ghost" onClick={() => setDraft(f)}>Editar</Button>
          <Button variant="danger" onClick={() => void removeFixed(f.id)}>Quitar</Button>
        </div>
      ))}
      {draft ? (
        <form className="space-y-3 rounded-xl bg-stone-50 p-3 dark:bg-stone-800/50"
          onSubmit={(e) => { e.preventDefault(); void submit(); }}>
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
            <Button variant="ghost" onClick={() => { setDraft(null); setError(''); }}>
              Cancelar
            </Button>
            <Button type="submit">Guardar</Button>
          </div>
        </form>
      ) : (
        <Button variant="ghost"
          onClick={() => setDraft(blank(categories.find((c) => c.kind === 'work')?.id ?? ''))}>
          + Añadir horario fijo
        </Button>
      )}
    </Section>
  );
}
