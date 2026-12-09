import type { FixedSchedule, UserProfile } from './types';
import { mealSpan } from './meals';
import { awakeMin, spanMin, toMin } from './time';

export interface DayCapacity {
  weekday: number;
  awake: number;
  fixed: number;
  commute: number;
  meals: number;
  /** Minutos despierto sin compromisos fijos, comidas ni desplazamientos. */
  free: number;
  isRestDay: boolean;
}

/** Une intervalos [ini, fin) solapados y devuelve los minutos totales cubiertos. */
export function coveredMin(intervals: Array<[number, number]>): number {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  let total = 0;
  let cur: [number, number] | null = null;
  for (const [s, e] of sorted) {
    if (!cur || s > cur[1]) {
      if (cur) total += cur[1] - cur[0];
      cur = [s, e];
    } else cur[1] = Math.max(cur[1], e);
  }
  return cur ? total + cur[1] - cur[0] : total;
}

/** Capacidad de un día de la semana (primer paso del motor de planificación). */
export function dayCapacity(
  profile: UserProfile, fixed: FixedSchedule[], weekday: number,
): DayCapacity {
  const awake = awakeMin(profile.wakeTime, profile.sleepTime);
  const today = fixed.filter((f) => f.days.includes(weekday));
  const fixedIv: Array<[number, number]> = [];
  const commuteIv: Array<[number, number]> = [];
  for (const f of today) {
    const s = toMin(f.start);
    const e = s + spanMin(f.start, f.end);
    fixedIv.push([s, e]);
    if (f.commuteMin) commuteIv.push([s - f.commuteMin, s], [e, e + f.commuteMin]);
  }
  const mealIv: Array<[number, number]> = [];
  for (const m of profile.meals) {
    const span = mealSpan(m, fixedIv, commuteIv);
    if (span) mealIv.push(span);
  }
  const fixedM = coveredMin(fixedIv);
  const commute = coveredMin([...fixedIv, ...commuteIv]) - fixedM;
  const all = coveredMin([...fixedIv, ...commuteIv, ...mealIv]);
  const meals = all - fixedM - commute;
  const free = Math.max(0, awake - all);
  return {
    weekday, awake, fixed: fixedM, commute, meals, free,
    isRestDay: profile.restDays.includes(weekday),
  };
}

export function weekCapacity(profile: UserProfile, fixed: FixedSchedule[]): DayCapacity[] {
  return Array.from({ length: 7 }, (_, d) => dayCapacity(profile, fixed, d));
}
