import { generateWeekPlan, type EngineInput, type PlanResult } from './engine';
import { isFocus, kindOf } from './kinds';
import type { Category, Goal } from './types';

const TIER_TEXT = ['no es imprescindible', 'es imprescindible pero no cabía otra forma',
  'lo marcaste como «no mover», pero no cabía otra forma'];

/**
 * Hace que la semana quepa recortando sesiones, de lo menos a lo más prioritario:
 * 1) objetivos flexibles, 2) imprescindibles, 3) «no mover». Dentro de cada grupo, primero el
 * que más horas pide (y si hay problema de concentración, lo de concentración). Nunca se
 * queda sin plan por esto. Devuelve los objetivos ajustados, el plan y qué se recortó.
 */
export function reduceGoals(input: EngineInput, cats: Category[]):
  { goals: Goal[]; result: PlanResult; notes: string[] } {
  let goals = input.goals;
  let result = generateWeekPlan({ ...input, goals });
  const tierOf = (g: Goal) => (g.protected ? 2 : g.essential ? 1 : 0);
  const cut = new Map<string, number>();
  for (let i = 0; i < 120 && result.status === 'infeasible'; i++) {
    const live = goals.filter((g) => g.active && g.sessionsPerWeek > 0);
    if (!live.length) break;
    const tier = Math.min(...live.map(tierOf));
    let pool = live.filter((g) => tierOf(g) === tier);
    const focus = pool.filter((g) => isFocus(kindOf(g.categoryId, cats)));
    if (result.feasibility.focusBalance < 0 && focus.length) pool = focus;
    const weekly = (g: Goal) => g.minutesPerSession * g.sessionsPerWeek;
    const pick = pool.reduce((a, b) => (weekly(b) > weekly(a) ? b : a));
    cut.set(pick.id, tier);
    goals = goals.map((g) => (g.id === pick.id
      ? { ...g, sessionsPerWeek: g.sessionsPerWeek - 1, active: g.sessionsPerWeek - 1 > 0 }
      : g));
    result = generateWeekPlan({ ...input, goals });
  }
  const notes = input.goals.flatMap((g) => {
    const now = goals.find((x) => x.id === g.id)!;
    const left = now.active ? now.sessionsPerWeek : 0;
    return left < g.sessionsPerWeek
      ? [`«${g.title}» pasa de ${g.sessionsPerWeek} a ${left} ${left === 1 ? 'sesión' : 'sesiones'}: `
        + `${TIER_TEXT[cut.get(g.id) ?? 0]}.`] : [];
  });
  return { goals, result, notes };
}

/** Plan de esta semana con recorte automático (los objetivos guardados no cambian). */
export function planWithRelief(input: EngineInput, cats: Category[]):
  { result: PlanResult; notes: string[] } {
  const r = reduceGoals(input, cats);
  return { result: r.result, notes: r.notes.map((n) => `Esta semana no cabe todo: ${n}`) };
}
