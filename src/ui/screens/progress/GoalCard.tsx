import { WEEKDAYS } from '../../../domain/time';
import type { Mark, WeekStat } from '../../../domain/progress';
import type { Category, Goal } from '../../../domain/types';
import { GREEN, RED } from './WeekChart';

const CELL: Record<Mark, { cls: string; glyph: string; label: string }> = {
  done: { cls: 'bg-green-600 text-white border-transparent', glyph: '✓', label: 'hecho' },
  missed: { cls: 'bg-red-600 text-white border-transparent', glyph: '✗', label: 'no hecho' },
  pending: { cls: 'border-stone-400 text-stone-500', glyph: '?', label: 'sin confirmar' },
  upcoming: { cls: 'border-dashed border-stone-300 text-stone-300', glyph: '', label: 'por venir' },
  none: { cls: 'border-transparent text-stone-300', glyph: '·', label: 'sin sesión' },
};

/** Un objetivo: ticks de la semana (verde/rojo), meta, racha y barras de las últimas semanas. */
export function GoalCard({ goal, category, week, history, streak, onTap }: {
  goal: Goal; category?: Category; week: WeekStat; history: WeekStat[]; streak: number;
  onTap: (dayIndex: number, mark: Mark) => void;
}) {
  const color = category?.color ?? '#999';
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800
      dark:bg-stone-900/60">
      <div className="mb-3 flex items-center gap-2">
        <span>{category?.icon}</span>
        <h3 className="flex-1 text-sm font-semibold">{goal.title}</h3>
        {streak > 0 && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">
            🔥 {streak} sem. seguidas
          </span>
        )}
        <span className={`text-sm font-semibold ${week.met ? 'text-green-600' : ''}`}>
          {week.done}/{week.target}
        </span>
      </div>
      <div className="mb-3 grid grid-cols-7 gap-1.5 text-center">
        {week.marks.map((m, i) => {
          const c = CELL[m];
          const tappable = m !== 'none';
          return (
            <div key={i}>
              <div className="mb-1 text-[10px] uppercase text-stone-400">{WEEKDAYS[i]}</div>
              <button type="button" disabled={!tappable}
                aria-label={`${goal.title}, ${WEEKDAYS[i]}: ${c.label}`}
                onClick={() => onTap(i, m)}
                className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full border
                  text-sm font-bold transition ${c.cls}`}>{c.glyph}</button>
            </div>
          );
        })}
      </div>
      <div className="flex h-10 items-end gap-1" aria-label="Cumplimiento por semana">
        {history.map((w) => {
          const pct = Math.min(1, w.done / w.target);
          const closed = w.upcoming === 0 && w.pending === 0;
          const fill = w.met ? GREEN : closed && pct < 0.5 ? RED : '#f59e0b';
          return (
            <div key={w.weekStart} title={`Semana del ${w.weekStart}: ${w.done} de ${w.target}`}
              className="flex h-full w-6 shrink-0 items-end rounded-sm bg-stone-100
                dark:bg-stone-800">
              <div className="w-full rounded-sm"
                style={{ height: `${Math.max(pct * 100, 6)}%`, background: fill }} />
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[10px] text-stone-400" style={{ borderLeft: `3px solid ${color}`,
        paddingLeft: 6 }}>
        Toca un día: ? / por venir → ✓ → ✗ → sin responder. Barras: semanas recientes.
      </p>
    </section>
  );
}
