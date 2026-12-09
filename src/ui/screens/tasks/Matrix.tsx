import { PRIORITIES } from '../../../domain/priorities';
import type { Priority, Task } from '../../../domain/types';

const GRID: Priority[] = [1, 2, 3, 4];

/** Matriz de Eisenhower: las cuatro prioridades de un vistazo. */
export function Matrix({ tasks, onEdit }: { tasks: Task[]; onEdit: (t: Task) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {GRID.map((p) => {
        const info = PRIORITIES[p];
        const mine = tasks.filter((t) => t.priority === p && t.status !== 'done');
        return (
          <div key={p} className="min-h-32 rounded-2xl border border-stone-200 p-3
            dark:border-stone-800" style={{ background: `${info.color}12` }}>
            <div className="text-xs font-semibold" style={{ color: info.color }}>{info.short}</div>
            <div className="mb-2 text-[10px] text-stone-500">{info.label}</div>
            <ul className="space-y-1">
              {mine.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => onEdit(t)}
                    className="w-full truncate rounded-md bg-white/80 px-2 py-1 text-left text-xs
                      dark:bg-stone-900/70">{t.title}</button>
                </li>
              ))}
              {mine.length === 0 && <li className="text-[11px] text-stone-400">Nada aquí</li>}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
