import { useState } from 'react';
import { WEEKDAYS } from '../../domain/time';
import { newId } from '../../domain/ids';
import type { Category, FixedSchedule } from '../../domain/types';
import { Button } from './ui';
import { FixedForm } from './FixedForm';

/** Lista editable de horarios fijos (perfil y onboarding). */
export function FixedList({ fixed, categories, onSave, onRemove }: {
  fixed: FixedSchedule[]; categories: Category[];
  onSave: (f: FixedSchedule) => void; onRemove: (id: string) => void;
}) {
  const [editing, setEditing] = useState<FixedSchedule | null>(null);
  const catOf = (id: string) => categories.find((c) => c.id === id);
  const blank = (): FixedSchedule => ({
    id: newId('fix'), title: '', days: [0, 1, 2, 3, 4], start: '09:00', end: '17:00',
    commuteMin: 0, categoryId: categories.find((c) => c.kind === 'work')?.id ?? '',
  });
  return (
    <div className="space-y-3">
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
          <Button variant="ghost" onClick={() => setEditing(f)}>Editar</Button>
          <Button variant="danger" onClick={() => onRemove(f.id)}>Quitar</Button>
        </div>
      ))}
      {editing ? (
        <FixedForm key={editing.id} initial={editing} categories={categories}
          onCancel={() => setEditing(null)}
          onSave={(f) => { onSave(f); setEditing(null); }} />
      ) : (
        <Button variant="ghost" onClick={() => setEditing(blank())}>
          + Añadir horario fijo
        </Button>
      )}
    </div>
  );
}
