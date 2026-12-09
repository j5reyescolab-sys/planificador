import type { Meal } from './types';
import { DAY_MIN, toMin } from './time';

type Iv = [number, number];

/**
 * Tramo real de una comida según lo que ya ocupa el día.
 * - `absorbing` (horarios fijos, eventos): si la comida empieza dentro, ya está incluida → null.
 * - `shifting` (trayectos): la comida se retrasa hasta que acaben.
 * Si choca con un compromiso posterior, se acorta hasta su inicio.
 */
export function mealSpan(meal: Meal, absorbing: Iv[], shifting: Iv[]): Iv | null {
  const inside = (s: number, list: Iv[]) => list.find(([a, b]) => s >= a && s < b);
  let s = toMin(meal.start);
  for (let hit = inside(s, shifting); hit; hit = inside(s, shifting)) s = hit[1];
  if (inside(s, absorbing)) return null;
  let e = s + meal.durationMin;
  for (const [a] of [...absorbing, ...shifting]) if (a > s && a < e) e = a;
  return e - s >= 10 && e <= DAY_MIN ? [s, e] : null;
}
