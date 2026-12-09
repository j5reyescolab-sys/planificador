import { dayCapacity } from '../../../domain/availability';
import { formatHours, WEEKDAYS, blockSpan, fromISO, weekdayOf } from '../../../domain/time';
import { todayISO } from '../../../domain/calendar';
import type { FixedSchedule, PlanBlock, UserProfile } from '../../../domain/types';

/** Cabecera de cada día con lo planificado frente a lo disponible. */
const TODAY = 'bg-stone-800 text-white dark:bg-stone-200 dark:text-stone-900';

export function DayHeaders({ dates, blocks, profile, fixed, onPick }: {
  dates: string[]; blocks: PlanBlock[]; profile: UserProfile; fixed: FixedSchedule[];
  onPick: (d: string) => void;
}) {
  const today = todayISO();
  return (
    <div className="flex">
      <div className="w-10 shrink-0" />
      <div className="grid flex-1" style={{ gridTemplateColumns: `repeat(${dates.length}, 1fr)` }}>
        {dates.map((d) => {
          const wd = weekdayOf(fromISO(d));
          const free = dayCapacity(profile, fixed, wd).free;
          const used = blocks.filter((b) => b.date === d && (b.source === 'goal'
            || b.source === 'task')).reduce((a, b) => a + blockSpan(b), 0);
          const pct = free ? Math.min(100, Math.round((used / free) * 100)) : 0;
          return (
            <button key={d} type="button" onClick={() => onPick(d)}
              className="px-0.5 pb-2 text-center">
              <div className="text-[10px] uppercase text-stone-500">{WEEKDAYS[wd]}</div>
              <div className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center
                rounded-full text-sm ${d === today ? TODAY : ''}`}>
                {fromISO(d).getDate()}
              </div>
              <div className="mx-1 mt-1 h-1 rounded-full bg-stone-200 dark:bg-stone-800"
                title={`${formatHours(used)} de ${formatHours(free)} libres`}>
                <div className={`h-full rounded-full
                  ${pct > 85 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-0.5 hidden text-[10px] text-stone-400 sm:block">
                {Math.round(used / 60)}/{Math.round(free / 60)} h
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
