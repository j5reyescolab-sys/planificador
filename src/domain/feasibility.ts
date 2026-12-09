import type { DayCapacity } from './availability';
import { isFocus, kindOf } from './kinds';
import type { Category, Goal, UserProfile } from './types';

export interface Feasibility {
  /** Minutos semanales que piden los objetivos activos. */
  demand: number;
  /** Minutos libres de la semana. */
  free: number;
  /** Minutos que se pueden planificar tras el margen y los descansos. */
  usable: number;
  ok: boolean;
  /** Minutos que sobran (+) o faltan (−). */
  balance: number;
  /** Trabajo/estudio/proyectos: solo caben en días que no son de descanso. */
  focusDemand: number;
  focusUsable: number;
  focusBalance: number;
  /** Objetivos cuya sesión no cabe en suficientes días. */
  issues: Array<{ goalId: string; daysThatFit: number }>;
}

export function goalWeeklyMin(goal: Goal): number {
  return goal.active ? goal.minutesPerSession * goal.sessionsPerWeek : 0;
}

/**
 * ¿Caben los objetivos en la semana? Se reserva `slackPercent` para imprevistos
 * y un descanso de `breakMin` tras cada sesión. Nunca se da por buena una semana imposible.
 */
export function checkFeasibility(
  profile: UserProfile, week: DayCapacity[], goals: Goal[], categories?: Category[],
): Feasibility {
  const active = goals.filter((g) => g.active);
  const demand = active.reduce((a, g) => a + goalWeeklyMin(g), 0);
  const breaks = active.reduce((a, g) => a + g.sessionsPerWeek * profile.breakMin, 0);
  const free = week.reduce((a, d) => a + d.free, 0);
  const usable = Math.max(0, Math.floor(free * (1 - profile.slackPercent / 100)) - breaks);
  const focus = active.filter((g) => isFocus(kindOf(g.categoryId, categories)));
  const focusDemand = focus.reduce((a, g) => a + goalWeeklyMin(g), 0);
  const focusBreaks = focus.reduce((a, g) => a + g.sessionsPerWeek * profile.breakMin, 0);
  const workFree = week.filter((d) => !d.isRestDay).reduce((a, d) => a + d.free, 0);
  const focusUsable = Math.max(
    0, Math.floor(workFree * (1 - profile.slackPercent / 100)) - focusBreaks);
  const focusBalance = focusUsable - focusDemand;
  const issues = active
    .map((g) => ({
      goalId: g.id,
      daysThatFit: week.filter((d) => d.free >= g.minutesPerSession).length,
    }))
    .filter((x, i) => x.daysThatFit < active[i].sessionsPerWeek);
  return {
    demand, free, usable, issues, focusDemand, focusUsable, focusBalance,
    ok: demand <= usable && focusBalance >= 0 && issues.length === 0,
    balance: usable - demand,
  };
}
