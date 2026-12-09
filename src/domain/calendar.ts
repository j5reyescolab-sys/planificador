import type { CalendarEvent, Goal, PlanBlock, Task, UserProfile } from './types';
import { addDaysISO, blockSpan, fromISO, toHHMM, toISO, toMin, weekStartISO } from './time';

/** Solo los bloques de objetivos y tareas se pueden mover; los compromisos fijos no. */
export const isMovable = (b: PlanBlock) => b.source === 'goal' || b.source === 'task';

/** Horas visibles de la cuadrícula: desde que te despiertas hasta que te acuestas. */
export function visibleHours(p: UserProfile): { from: number; to: number } {
  const wake = toMin(p.wakeTime);
  const sl = toMin(p.sleepTime);
  return { from: Math.floor(wake / 60), to: sl <= wake ? 24 : Math.ceil(sl / 60) };
}

export type MoveCheck = { ok: true } | { ok: false; reason: string };

/** ¿Cabe `moving` en `date` a las `start`? Dentro del horario despierto y sin pisar nada. */
export function canPlace(
  blocks: PlanBlock[], moving: PlanBlock, date: string, start: number, p: UserProfile,
): MoveCheck {
  const end = start + blockSpan(moving);
  const sl = toMin(p.sleepTime);
  const limit = sl <= toMin(p.wakeTime) ? 1440 : sl;
  if (start < toMin(p.wakeTime) || end > limit) {
    return { ok: false, reason: 'Eso cae fuera de tu horario despierto.' };
  }
  const clash = blocks.find((b) => b.id !== moving.id && b.date === date && b.source !== 'break'
    && toMin(b.start) < end && toMin(b.start) + blockSpan(b) > start);
  if (clash) return { ok: false, reason: 'Ese hueco ya está ocupado.' };
  return { ok: true };
}

/** Bloque movido: queda bloqueado para que replanificar no lo toque. */
export function movedBlock(b: PlanBlock, date: string, start: number): PlanBlock {
  return { ...b, date, start: toHHMM(start), end: toHHMM(start + blockSpan(b)), locked: true };
}

/** 6 semanas (42 días) que cubren el mes de `anchor`, empezando en lunes. */
export function monthGrid(anchor: string): string[] {
  const d = fromISO(anchor);
  const first = weekStartISO(new Date(d.getFullYear(), d.getMonth(), 1));
  return Array.from({ length: 42 }, (_, i) => addDaysISO(first, i));
}

export function weekDates(anchor: string): string[] {
  const s = weekStartISO(fromISO(anchor));
  return Array.from({ length: 7 }, (_, i) => addDaysISO(s, i));
}

export interface GoalProgress { goal: Goal; planned: number; done: number; target: number }

/** Sesiones por objetivo en el rango: planificadas, hechas y objetivo semanal. */
export function goalProgress(blocks: PlanBlock[], goals: Goal[]): GoalProgress[] {
  return goals.filter((g) => g.active).map((goal) => {
    const mine = blocks.filter((b) => b.source === 'goal' && b.refId === goal.id);
    const days = (st?: PlanBlock['status']) =>
      new Set(mine.filter((b) => !st || b.status === st).map((b) => b.date)).size;
    return { goal, planned: days(), done: days('done'), target: goal.sessionsPerWeek };
  });
}

export interface DayAgenda {
  planned: number;
  categories: string[];
  deadlines: Task[];
  events: CalendarEvent[];
}

/** Resumen de un día para la vista mensual. */
export function dayAgenda(
  date: string, blocks: PlanBlock[], tasks: Task[], events: CalendarEvent[],
): DayAgenda {
  const work = blocks.filter((b) =>
    b.date === date && (b.source === 'goal' || b.source === 'task'));
  return {
    planned: work.reduce((a, b) => a + blockSpan(b), 0),
    categories: [...new Set(work.map((b) => b.categoryId ?? ''))].filter(Boolean),
    deadlines: tasks.filter((t) => t.deadline === date && t.status !== 'done'),
    events: events.filter((e) => e.date === date),
  };
}

export const todayISO = () => toISO(new Date());
