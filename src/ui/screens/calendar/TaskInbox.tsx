import { useDraggable } from '@dnd-kit/core';
import { PRIORITIES } from '../../../domain/priorities';
import { formatHours } from '../../../domain/time';
import type { Category, Task } from '../../../domain/types';

export function TaskChip({ task, categories, scheduled }: {
  task: Task; categories: Category[]; scheduled?: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } =
    useDraggable({ id: `task:${task.id}` });
  const color = categories.find((c) => c.id === task.categoryId)?.color ?? '#999';
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} role="button"
      aria-label={`Tarea ${task.title}`}
      className={`shrink-0 cursor-grab touch-none rounded-lg border border-stone-200 bg-white
        px-2.5 py-1.5 text-xs shadow-sm dark:border-stone-700 dark:bg-stone-900
        ${isDragging ? 'opacity-30' : ''} ${scheduled ? 'opacity-60' : ''}`}
      style={{ borderLeft: `3px solid ${color}` }}>
      <div className="max-w-40 truncate font-medium">{task.title}</div>
      <div className="text-[10px]" style={{ color: PRIORITIES[task.priority].color }}>
        ● {formatHours(task.durationMin)}{scheduled ? ' · ya en calendario' : ''}
      </div>
    </div>
  );
}

/** Tareas abiertas listas para arrastrar al calendario (primero las que no tienen hueco). */
export function TaskInbox({ tasks, categories, scheduled }: {
  tasks: Task[]; categories: Category[]; scheduled: Set<string | undefined>;
}) {
  const open = tasks.filter((t) => t.status !== 'done')
    .sort((a, b) => Number(scheduled.has(a.id)) - Number(scheduled.has(b.id))
      || a.priority - b.priority);
  if (!open.length) return null;
  return (
    <div className="mb-3">
      <div className="mb-1 text-[11px] text-stone-500">
        Arrastra una tarea al calendario para darle hora
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {open.map((t) => (
          <TaskChip key={t.id} task={t} categories={categories} scheduled={scheduled.has(t.id)} />
        ))}
      </div>
    </div>
  );
}
