import { addDaysISO, fromISO, toISO, weekdayOf } from '../time';
import type { Cutter } from './fold';

const DAY_NAMES = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];
const PRE = '(?:para el |para |antes del |antes de |hasta el |hasta |del |este |el |en )?';

/** Próxima vez que cae `weekday` (0 = lunes), estrictamente después de `today`. */
export function nextWeekday(today: string, weekday: number): string {
  const diff = ((weekday - weekdayOf(fromISO(today)) + 6) % 7) + 1;
  return addDaysISO(today, diff);
}

function dayOfMonth(today: string, day: number, month?: number): string | null {
  const t = fromISO(today);
  let y = t.getFullYear();
  let m = month ?? t.getMonth();
  let d = new Date(y, m, day);
  if (d.getMonth() !== m) return null;
  if (toISO(d) < today) {
    if (month === undefined) m += 1; else y += 1;
    d = new Date(y, m, day);
  }
  return toISO(d);
}

/** Fecha en español coloquial: hoy, mañana, el viernes, el 15, 15 de enero, 3/12, en 3 días. */
export function takeDate(c: Cutter, today: string): string | null {
  let m = c.take(new RegExp(`\\b${PRE}pasado manana\\b`));
  if (m) return addDaysISO(today, 2);
  if ((m = c.take(new RegExp(`\\b${PRE}manana\\b`)))) return addDaysISO(today, 1);
  if ((m = c.take(new RegExp(`\\b${PRE}hoy\\b`)))) return today;
  if ((m = c.take(/\ben (\d+) (dias?|semanas?)\b/))) {
    return addDaysISO(today, +m[1] * (m[2].startsWith('semana') ? 7 : 1));
  }
  if ((m = c.take(/\b(?:la )?(?:semana que viene|proxima semana)\b/))) {
    return nextWeekday(today, 0);
  }
  if ((m = c.take(new RegExp(`\\b${PRE}(${DAY_NAMES.join('|')})\\b`)))) {
    return nextWeekday(today, DAY_NAMES.indexOf(m[1]));
  }
  if ((m = c.take(new RegExp(`\\b${PRE}(\\d{1,2}) de (${MONTHS.join('|')})\\b`)))) {
    return dayOfMonth(today, +m[1], MONTHS.indexOf(m[2]));
  }
  if ((m = c.take(/\b(\d{1,2})\/(\d{1,2})\b/))) return dayOfMonth(today, +m[1], +m[2] - 1);
  if ((m = c.take(/\bel (\d{1,2})\b(?! ?(?:h|horas?|min))/))) return dayOfMonth(today, +m[1]);
  return null;
}
