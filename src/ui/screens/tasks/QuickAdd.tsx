import { useMemo, useState } from 'react';
import { useProfile } from '../../../state/useProfile';
import { useTasks } from '../../../state/useTasks';
import { parseQuickTask } from '../../../domain/nlp/quickTask';
import { PRIORITIES } from '../../../domain/priorities';
import { describeRecurrence } from '../../../domain/recurrence';
import { formatHours, fromISO, toISO } from '../../../domain/time';
import { Button } from '../../components/ui';

/** Alta rápida: una frase se convierte en tarea. Muestra lo que ha entendido antes de crear. */
export function QuickAdd() {
  const { categories } = useProfile();
  const add = useTasks((s) => s.add);
  const [text, setText] = useState('');
  const today = toISO(new Date());
  const parsed = useMemo(() => (text.trim() ? parseQuickTask(text, today) : null),
    [text, today]);

  const submit = async () => {
    if (!parsed) return;
    const cat = categories.find((c) => c.kind === parsed.kind) ?? categories[0];
    await add({
      title: parsed.title, categoryId: cat.id, durationMin: parsed.durationMin,
      deadline: parsed.deadline, priority: parsed.priority, recurrence: parsed.recurrence,
      splittable: true,
    });
    setText('');
  };
  const cat = parsed && categories.find((c) => c.kind === parsed.kind);
  const chip = 'rounded-full bg-stone-100 px-2 py-0.5 text-[11px] dark:bg-stone-800';

  return (
    <form className="mb-5" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <div className="flex gap-2">
        <input className="flex-1 text-base" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Ej.: Editar el vídeo mañana 2 horas urgente" aria-label="Nueva tarea" />
        <Button type="submit">Añadir</Button>
      </div>
      {parsed && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-stone-600
          dark:text-stone-300">
          <span className="text-sm font-medium">{parsed.title}</span>
          <span className={chip}>⏱ {formatHours(parsed.durationMin)}</span>
          {parsed.deadline && (
            <span className={chip}>📅 {fromISO(parsed.deadline).toLocaleDateString('es-ES',
              { weekday: 'short', day: 'numeric', month: 'short' })}</span>
          )}
          <span className={chip} style={{ color: PRIORITIES[parsed.priority].color }}>
            ● {PRIORITIES[parsed.priority].label}
          </span>
          {cat && <span className={chip}>{cat.icon} {cat.name}</span>}
          {parsed.recurrence && (
            <span className={chip}>↻ {describeRecurrence(parsed.recurrence)}</span>
          )}
        </div>
      )}
    </form>
  );
}
