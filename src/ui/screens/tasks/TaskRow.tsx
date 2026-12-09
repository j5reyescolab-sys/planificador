import { PRIORITIES } from '../../../domain/priorities';
import { describeRecurrence } from '../../../domain/recurrence';
import { formatHours, fromISO, toISO } from '../../../domain/time';
import type { Category, Task } from '../../../domain/types';

const NEXT: Record<Task['status'], Task['status']> = {
  pending: 'in_progress', in_progress: 'done', done: 'pending',
};
const ICON: Record<Task['status'], string> = { pending: '○', in_progress: '◐', done: '●' };
const LABEL: Record<Task['status'], string> = {
  pending: 'Pendiente', in_progress: 'En curso', done: 'Completada',
};

/** Una tarea: estado (toque para avanzar), chips de datos y edición al pulsar el título. */
export function TaskRow({ task, categories, scheduled, onStatus, onEdit }: {
  task: Task; categories: Category[]; scheduled: boolean;
  onStatus: (s: Task['status']) => void; onEdit: () => void;
}) {
  const cat = categories.find((c) => c.id === task.categoryId);
  const pr = PRIORITIES[task.priority];
  const overdue = task.deadline && task.deadline < toISO(new Date()) && task.status !== 'done';
  const chip = 'rounded-full bg-stone-100 px-2 py-0.5 text-[11px] dark:bg-stone-800';
  return (
    <div className="flex items-start gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2.5
      dark:border-stone-800 dark:bg-stone-900/60">
      <button type="button" className="mt-0.5 text-lg leading-none" style={{ color: pr.color }}
        aria-label={`${LABEL[task.status]}. Cambiar estado de ${task.title}`}
        onClick={() => onStatus(NEXT[task.status])}>{ICON[task.status]}</button>
      <button type="button" className="flex-1 text-left" onClick={onEdit}>
        <div className={`text-sm font-medium
          ${task.status === 'done' ? 'line-through opacity-50' : ''}`}>
          {task.title}
        </div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {cat && (
            <span className={chip} style={{ borderLeft: `3px solid ${cat.color}` }}>
              {cat.name}
            </span>
          )}
          <span className={chip}>⏱ {formatHours(task.durationMin)}</span>
          {task.deadline && (
            <span className={`${chip} ${overdue ? 'text-red-600' : ''}`}>
              📅 {fromISO(task.deadline).toLocaleDateString('es-ES',
                { day: 'numeric', month: 'short' })}{overdue && ' · vencida'}
            </span>
          )}
          {task.recurrence && (
            <span className={chip}>↻ {describeRecurrence(task.recurrence)}</span>
          )}
          {scheduled && <span className={chip}>🗓️ En el calendario</span>}
          {task.status === 'in_progress' && <span className={chip}>En curso</span>}
        </div>
      </button>
    </div>
  );
}
