import { dayCapacity } from './availability';
import { blockSpan, fromISO, weekdayOf } from './time';
import type { FixedSchedule, PlanBlock, Task, UserProfile } from './types';

export interface ReorgSignals {
  /** Sesiones marcadas «no hecho» de esta semana (hay que recuperarlas). */
  missed: number;
  /** Tareas abiertas cuya fecha límite ya pasó. */
  overdue: number;
  /** Días de la semana con más del 90 % de su tiempo libre planificado. */
  overloaded: string[];
  /** Hay algo que merece proponer una reorganización. */
  any: boolean;
}

/** Detecta cuándo conviene reorganizar (para sugerirlo, nunca para hacerlo solo). */
export function reorgSignals(
  blocks: PlanBlock[], tasks: Task[], profile: UserProfile, fixed: FixedSchedule[], today: string,
): ReorgSignals {
  const work = blocks.filter((b) => b.source === 'goal' || b.source === 'task');
  const missed = work.filter((b) => b.status === 'skipped').length;
  const overdue = tasks.filter((t) => t.status !== 'done' && t.deadline && t.deadline < today)
    .length;
  const overloaded = [...new Set(work.filter((b) => b.date >= today).map((b) => b.date))]
    .filter((date) => {
      const free = dayCapacity(profile, fixed, weekdayOf(fromISO(date))).free;
      const used = work.filter((b) => b.date === date && b.status !== 'skipped')
        .reduce((a, b) => a + blockSpan(b), 0);
      return free > 0 && used / free > 0.9;
    });
  return { missed, overdue, overloaded, any: missed + overdue + overloaded.length > 0 };
}
