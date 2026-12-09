import type { FixedSchedule, UserProfile } from './types';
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
  const fixedIv = today.map((f): [number, number] => {
    const s = toMin(f.start);
    return [s, s + spanMin(f.start, f.end)];
  });
  const fixedM = coveredMin(fixedIv);
  // Ida y vuelta por cada compromiso fijo con desplazamiento.
  const commute = today.reduce((a, f) => a + f.commuteMin * 2, 0);
  const meals = profile.meals.reduce((a, m) => a + m.durationMin, 0);
  const free = Math.max(0, awake - fixedM - commute - meals);
  return {
    weekday, awake, fixed: fixedM, commute, meals, free,
    isRestDay: profile.restDays.includes(weekday),
  };
}

export function weekCapacity(profile: UserProfile, fixed: FixedSchedule[]): DayCapacity[] {
  return Array.from({ length: 7 }, (_, d) => dayCapacity(profile, fixed, d));
}
