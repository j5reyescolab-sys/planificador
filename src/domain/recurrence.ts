import { newId } from './ids';
import { addDaysISO, fromISO, toISO, weekdayOf } from './time';
import type { Recurrence, Task } from './types';

function addMonths(iso: string, n: number): string {
  const d = fromISO(iso);
  const day = d.getDate();
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(day, last));
  return toISO(t);
}

/** Siguiente fecha de una repetición, estrictamente posterior a `base`. */
export function nextDate(rec: Recurrence, base: string): string | null {
  let next: string;
  if (rec.freq === 'daily') next = addDaysISO(base, rec.interval);
  else if (rec.freq === 'monthly') next = addMonths(base, rec.interval);
  else if (rec.byWeekday?.length) {
    next = addDaysISO(base, 1);
    for (let i = 0; i < 7 && !rec.byWeekday.includes(weekdayOf(fromISO(next))); i++) {
      next = addDaysISO(next, 1);
    }
  } else next = addDaysISO(base, 7 * rec.interval);
  return rec.until && next > rec.until ? null : next;
}

/**
 * Nueva ocurrencia al completar una tarea que se repite. Parte de la fecha límite si aún
 * no ha pasado, o de hoy si se completa tarde (no se acumulan atrasadas).
 */
export function spawnNext(t: Task, today: string): Task | null {
  if (!t.recurrence) return null;
  const base = t.deadline && t.deadline > today ? t.deadline : today;
  const deadline = nextDate(t.recurrence, base);
  if (!deadline) return null;
  return {
    ...t, id: newId('task'), status: 'pending', deadline, doneAt: undefined,
    createdAt: new Date().toISOString(),
  };
}

const DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

export function describeRecurrence(r: Recurrence): string {
  const n = r.interval;
  if (r.freq === 'daily') return n === 1 ? 'Cada día' : `Cada ${n} días`;
  if (r.freq === 'monthly') return n === 1 ? 'Cada mes' : `Cada ${n} meses`;
  if (r.byWeekday?.length) return `Cada ${r.byWeekday.map((d) => DAYS[d]).join(', ')}`;
  return n === 1 ? 'Cada semana' : `Cada ${n} semanas`;
}
