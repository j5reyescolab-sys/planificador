import { formatHours, fromISO } from '../../../domain/time';
import type { MonthStat } from '../../../domain/stats';

/** Evolución mensual: horas confirmadas por mes, con sesiones y tareas debajo. */
export function MonthChart({ months }: { months: MonthStat[] }) {
  const max = Math.max(60, ...months.map((m) => m.doneMin));
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800
      dark:bg-stone-900/60">
      <h2 className="mb-3 text-sm font-semibold">Evolución mensual</h2>
      <div className="flex h-32 items-end gap-2" role="img"
        aria-label={`Horas hechas por mes: ${months.map((m) =>
          `${m.month} ${formatHours(m.doneMin)}`).join(', ')}`}>
        {months.map((m) => (
          <div key={m.month} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[10px] tabular-nums text-stone-500">
              {m.doneMin ? formatHours(m.doneMin) : ''}
            </span>
            <div className="w-full max-w-10 rounded-t bg-sky-500"
              style={{ height: `${Math.max(2, (m.doneMin / max) * 88)}px` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2">
        {months.map((m) => (
          <div key={m.month} className="flex-1 text-center text-[10px] text-stone-500">
            <div className="font-medium capitalize">
              {fromISO(`${m.month}-01`).toLocaleDateString('es-ES', { month: 'short' })}
            </div>
            <div>{m.sessions} ses.</div>
            <div>{m.tasks} tar.</div>
          </div>
        ))}
      </div>
    </section>
  );
}
