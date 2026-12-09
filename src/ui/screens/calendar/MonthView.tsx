import { WEEKDAYS, fromISO } from '../../../domain/time';
import { dayAgenda, monthGrid, todayISO } from '../../../domain/calendar';
import type { CalendarEvent, Category, PlanBlock, Task } from '../../../domain/types';

/** Vista mensual: carga de cada día, fechas límite (⚑) y eventos. */
const TODAY = 'bg-stone-800 text-white dark:bg-stone-200 dark:text-stone-900';

export function MonthView({ anchor, blocks, tasks, events, categories, onPick }: {
  anchor: string; blocks: PlanBlock[]; tasks: Task[]; events: CalendarEvent[];
  categories: Category[]; onPick: (d: string) => void;
}) {
  const month = fromISO(anchor).getMonth();
  const today = todayISO();
  return (
    <div>
      <div className="mb-1 grid grid-cols-7 text-center text-[10px] uppercase text-stone-500">
        {WEEKDAYS.map((w) => <div key={w}>{w}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl bg-stone-200
        dark:bg-stone-800">
        {monthGrid(anchor).map((d) => {
          const a = dayAgenda(d, blocks, tasks, events);
          const inMonth = fromISO(d).getMonth() === month;
          return (
            <button key={d} type="button" onClick={() => onPick(d)} aria-label={d}
              className={`flex min-h-16 flex-col items-start gap-1 bg-stone-50 p-1 text-left
                dark:bg-stone-950 ${inMonth ? '' : 'opacity-40'}`}>
              <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs
                ${d === today ? TODAY : ''}`}>
                {fromISO(d).getDate()}
              </span>
              <span className="flex flex-wrap gap-0.5">
                {a.categories.map((c) => (
                  <i key={c} className="h-1.5 w-1.5 rounded-full"
                    style={{ background: categories.find((x) => x.id === c)?.color }} />
                ))}
              </span>
              {a.deadlines.length > 0 && (
                <span className="text-[10px] text-red-500">⚑ {a.deadlines.length}</span>
              )}
              {a.events.length > 0 && (
                <span className="text-[10px] text-sky-600">● {a.events.length}</span>
              )}
              {a.planned > 0 && (
                <span className="text-[10px] text-stone-400">{+(a.planned / 60).toFixed(1)} h</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
