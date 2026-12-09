import type { Goal, PlanBlock } from './types';
import { addDaysISO, blockSpan, toMin, weekStartISO, fromISO } from './time';

/** done ✓ verde · missed ✗ rojo · pending: ya pasó, sin confirmar · upcoming: por venir. */
export type Mark = 'done' | 'missed' | 'pending' | 'upcoming' | 'none';
export interface Now { date: string; minute: number }

export interface WeekStat {
  weekStart: string;
  marks: Mark[];
  done: number;
  missed: number;
  pending: number;
  upcoming: number;
  target: number;
  met: boolean;
}

const endMin = (b: PlanBlock) => toMin(b.start) + blockSpan(b);

export function dayMark(dayBlocks: PlanBlock[], date: string, now: Now): Mark {
  if (!dayBlocks.length) return 'none';
  if (dayBlocks.some((b) => b.status === 'done' || b.status === 'partial')) return 'done';
  if (dayBlocks.some((b) => b.status === 'skipped')) return 'missed';
  const over = date < now.date
    || (date === now.date && Math.max(...dayBlocks.map(endMin)) <= now.minute);
  return over ? 'pending' : 'upcoming';
}

/** Una semana de un objetivo: una marca por día (sesión hecha, fallada, pendiente…). */
export function goalWeek(goal: Goal, blocks: PlanBlock[], weekStart: string, now: Now): WeekStat {
  const marks = Array.from({ length: 7 }, (_, i) => {
    const date = addDaysISO(weekStart, i);
    const mine = blocks.filter((b) => b.source === 'goal' && b.refId === goal.id
      && b.date === date);
    return dayMark(mine, date, now);
  });
  const n = (m: Mark) => marks.filter((x) => x === m).length;
  return {
    weekStart, marks, done: n('done'), missed: n('missed'), pending: n('pending'),
    upcoming: n('upcoming'), target: goal.sessionsPerWeek, met: n('done') >= goal.sessionsPerWeek,
  };
}

/** Últimas `n` semanas (de la más antigua a la actual), sin las anteriores al primer plan. */
export function goalHistory(goal: Goal, blocks: PlanBlock[], n: number, now: Now): WeekStat[] {
  const current = weekStartISO(fromISO(now.date));
  const weeks = Array.from({ length: n }, (_, i) =>
    goalWeek(goal, blocks, addDaysISO(current, -7 * (n - 1 - i)), now));
  const first = weeks.findIndex((w) => w.marks.some((m) => m !== 'none'));
  return first < 0 ? [] : weeks.slice(first);
}

/** Semanas seguidas cumpliendo el objetivo. La semana en curso solo suma si ya se cumplió. */
export function weekStreak(history: WeekStat[], now: Now): number {
  const current = weekStartISO(fromISO(now.date));
  let streak = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const w = history[i];
    if (w.met) streak++;
    else if (w.weekStart !== current) break;
  }
  return streak;
}

/** % de sesiones confirmadas que se hicieron (null si aún no hay ninguna confirmada). */
export function constancy(stats: WeekStat[]): number | null {
  const done = stats.reduce((a, w) => a + w.done, 0);
  const missed = stats.reduce((a, w) => a + w.missed, 0);
  return done + missed === 0 ? null : Math.round((done / (done + missed)) * 100);
}

/** Suma de todos los objetivos por semana (para el gráfico general). */
export function overallHistory(goals: Goal[], blocks: PlanBlock[], n: number, now: Now) {
  const active = goals.filter((g) => g.active);
  const current = weekStartISO(fromISO(now.date));
  return Array.from({ length: n }, (_, i) => {
    const weekStart = addDaysISO(current, -7 * (n - 1 - i));
    const ws = active.map((g) => goalWeek(g, blocks, weekStart, now));
    const sum = (k: 'done' | 'missed' | 'pending' | 'upcoming') =>
      ws.reduce((a, w) => a + w[k], 0);
    const total = sum('done') + sum('missed') + sum('pending') + sum('upcoming');
    // Las semanas sin ninguna sesión planificada no tienen meta (aún no usabas la app).
    return { weekStart, done: sum('done'), missed: sum('missed'), pending: sum('pending'),
      upcoming: sum('upcoming'), target: total ? ws.reduce((a, w) => a + w.target, 0) : 0 };
  });
}
