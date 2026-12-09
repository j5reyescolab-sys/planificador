/** Utilidades de hora del día. Todo en minutos desde las 00:00. */

export const DAY_MIN = 24 * 60;
export const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;

export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function toHHMM(min: number): string {
  const m = ((Math.round(min) % DAY_MIN) + DAY_MIN) % DAY_MIN;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Duración de un tramo; si `end` <= `start` cruza la medianoche. */
export function spanMin(start: string, end: string): number {
  const d = toMin(end) - toMin(start);
  return d > 0 ? d : d + DAY_MIN;
}

/** Minutos de sueño entre la hora de acostarse y la de despertarse. */
export function sleepMin(sleepTime: string, wakeTime: string): number {
  return spanMin(sleepTime, wakeTime);
}

/** Minutos despierto en un día. */
export function awakeMin(wakeTime: string, sleepTime: string): number {
  return DAY_MIN - sleepMin(sleepTime, wakeTime);
}

/** Día de la semana con lunes = 0. */
export function weekdayOf(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function formatHours(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}
