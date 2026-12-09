import { generateWeekPlan, type EngineInput, type PlanResult } from './engine';
import { isFocus, kindOf } from './kinds';
import type { Category, Goal } from './types';

/**
 * Si la semana no cabe entera, recorta sesiones de los objetivos flexibles (no imprescindibles
 * ni «no mover») hasta que quepa, empezando por el que más horas pide. Solo afecta a esta
 * semana: los objetivos guardados no cambian. Devuelve el plan y qué se ha recortado.
 */
export function planWithRelief(input: EngineInput, cats: Category[]):
  { result: PlanResult; notes: string[] } {
  let goals = input.goals;
  let result = generateWeekPlan({ ...input, goals });
  for (let i = 0; i < 60 && result.status === 'infeasible'; i++) {
    const flex = goals.filter((g) => g.active && !g.essential && !g.protected
      && g.sessionsPerWeek > 0);
    const focusOnly = flex.filter((g) => isFocus(kindOf(g.categoryId, cats)));
    const pool = result.feasibility.focusBalance < 0 && focusOnly.length ? focusOnly : flex;
    if (!pool.length) break;
    const weekly = (g: Goal) => g.minutesPerSession * g.sessionsPerWeek;
    const pick = pool.reduce((a, b) => (weekly(b) > weekly(a) ? b : a));
    goals = goals.map((g) => (g.id === pick.id
      ? { ...g, sessionsPerWeek: g.sessionsPerWeek - 1, active: g.sessionsPerWeek - 1 > 0 }
      : g));
    result = generateWeekPlan({ ...input, goals });
  }
  const notes = input.goals.flatMap((g) => {
    const now = goals.find((x) => x.id === g.id)!;
    const left = now.active ? now.sessionsPerWeek : 0;
    return left < g.sessionsPerWeek
      ? [`Esta semana no cabe todo: «${g.title}» pasa de ${g.sessionsPerWeek} a ${left} `
        + `sesiones (solo esta semana).`] : [];
  });
  return { result, notes };
}
