import type { Category, Goal, PlanBlock, Task } from './types';
import { blockSpan, fromISO } from './time';
import { constancy, goalHistory, weekStreak, type Now } from './progress';

export interface CategoryHours { id: string; name: string; color: string; icon: string;
  plannedMin: number; doneMin: number }

const inRange = (b: PlanBlock, from: string, to: string) => b.date >= from && b.date <= to;
const counts = (b: PlanBlock) => ['goal', 'task', 'event'].includes(b.source);

/** Horas por categoría en un rango: planificadas (sin las saltadas) y confirmadas como hechas.
 *  Los descansos se agrupan aparte. */
export function hoursByCategory(
  blocks: PlanBlock[], cats: Category[], from: string, to: string,
): CategoryHours[] {
  const acc = new Map<string, CategoryHours>();
  const slot = (key: string): CategoryHours => {
    if (!acc.has(key)) {
      const c = cats.find((x) => x.id === key);
      acc.set(key, { id: key, name: c?.name ?? 'Descanso', color: c?.color ?? '#a8a29e',
        icon: c?.icon ?? '😌', plannedMin: 0, doneMin: 0 });
    }
    return acc.get(key)!;
  };
  for (const b of blocks.filter((x) => inRange(x, from, to) && x.status !== 'skipped')) {
    if (!counts(b) && b.source !== 'break') continue;
    const s = slot(counts(b) ? b.categoryId ?? 'none' : 'break');
    s.plannedMin += blockSpan(b);
    if (b.status === 'done' || b.status === 'partial') s.doneMin += blockSpan(b);
  }
  return [...acc.values()].sort((a, b) => b.plannedMin - a.plannedMin);
}

export interface MonthStat { month: string; doneMin: number; sessions: number; tasks: number }

/** Últimos `n` meses (YYYY-MM, del más antiguo al actual): horas hechas, sesiones y tareas. */
export function monthlyEvolution(
  blocks: PlanBlock[], tasks: Task[], n: number, today: string,
): MonthStat[] {
  const t = fromISO(today);
  const months = Array.from({ length: n }, (_, i) => {
    const d = new Date(t.getFullYear(), t.getMonth() - (n - 1 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  return months.map((month) => {
    const done = blocks.filter((b) => b.date.startsWith(month) && counts(b)
      && (b.status === 'done' || b.status === 'partial'));
    return { month, doneMin: done.reduce((a, b) => a + blockSpan(b), 0),
      sessions: done.filter((b) => b.source === 'goal').length,
      tasks: tasks.filter((x) => x.status === 'done' && x.doneAt?.startsWith(month)).length };
  });
}

export interface Reward { id: string; icon: string; title: string; hint: string;
  earned: boolean; progress: number }

/** Premios a la constancia: se ganan por hábito, nunca por hacer más horas. */
export function rewards(
  goals: Goal[], blocks: PlanBlock[], tasks: Task[], now: Now,
): Reward[] {
  const active = goals.filter((g) => g.active);
  const hist = active.map((g) => goalHistory(g, blocks, 26, now));
  const best = Math.max(0, ...hist.map((h) => weekStreak(h, now)));
  const rate = constancy(hist.flat());
  const confirmed = hist.flat().reduce((a, w) => a + w.done + w.missed, 0);
  const doneTasks = tasks.filter((x) => x.status === 'done').length;
  const rest = blocks.some((b) => b.status === 'done'
    && active.some((g) => g.id === b.refId && b.source === 'goal'));
  const mk = (id: string, icon: string, title: string, hint: string, value: number, goal: number):
    Reward => ({ id, icon, title, hint, earned: value >= goal,
    progress: Math.min(1, value / goal) });
  return [
    mk('first', '🌱', 'Primer paso', 'Confirma tu primera sesión', rest ? 1 : 0, 1),
    mk('w2', '🔥', 'Dos semanas seguidas', 'Cumple una meta 2 semanas', best, 2),
    mk('w4', '🏅', 'Un mes de constancia', 'Cumple una meta 4 semanas', best, 4),
    mk('w8', '🏆', 'Dos meses de constancia', 'Cumple una meta 8 semanas', best, 8),
    mk('rate', '🎯', 'Fiable', '80 % de constancia con 10 sesiones confirmadas',
      confirmed >= 10 ? (rate ?? 0) : 0, 80),
    mk('t10', '✅', '10 tareas hechas', 'Completa 10 tareas', doneTasks, 10),
    mk('t50', '🚀', '50 tareas hechas', 'Completa 50 tareas', doneTasks, 50),
  ];
}
