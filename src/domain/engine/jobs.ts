import { isFocus, kindOf } from '../kinds';
import type { Category, Goal, Task, UserProfile } from '../types';
import type { DayState } from './grid';
import type { Job, Style } from './types';

const BLOCK_MAX = { long: 90, short: 45 } as const;

export function styleOf(categoryId: string, categories: Category[]): Style {
  const k = kindOf(categoryId, categories);
  if (isFocus(k)) return 'focus';
  if (k === 'sport' || k === 'health') return 'sport';
  if (k === 'home') return 'light';
  return 'relax';
}

/** Parte una sesión larga en trozos equilibrados (múltiplos de 15 min). */
export function chunkify(total: number, max: number, split: boolean): number[] {
  if (!split || total <= max + 30) return [total];
  const n = Math.ceil(total / max);
  const size = Math.ceil(total / n / 15) * 15;
  const out: number[] = [];
  for (let left = total; left > 0; left -= size) out.push(Math.min(size, left));
  return out;
}

const canSplit = (s: Style) => s === 'focus' || s === 'light';

export function goalJob(g: Goal, p: UserProfile, cats: Category[], days: DayState[]): Job {
  const style = styleOf(g.categoryId, cats);
  return {
    kind: 'goal', refId: g.id, title: g.title, categoryId: g.categoryId, style,
    chunks: chunkify(g.minutesPerSession, BLOCK_MAX[p.blockStyle], canSplit(style)),
    window: g.preferredWindow, urgency: 0, minIdx: 0, maxIdx: days.length - 1,
    relaxedCap: g.essential || g.protected, lowPriority: false, restOk: style !== 'focus',
  };
}

export function taskJob(t: Task, p: UserProfile, cats: Category[], days: DayState[]): Job {
  const style = styleOf(t.categoryId, cats);
  let maxIdx = days.length - 1;
  let overdue = false;
  const first = t.notBefore ? days.findIndex((d) => d.date >= t.notBefore!) : 0;
  const minIdx = first < 0 ? days.length : first;
  if (t.deadline) {
    const idx = days.filter((d) => d.date <= t.deadline!).length - 1;
    overdue = idx < 0;
    maxIdx = overdue ? days.length - 1 : idx;
  }
  const urgency = overdue || t.priority === 1 ? 0.8 : { 2: 0.15, 3: 0.5, 4: 0 }[t.priority] ?? 0;
  return {
    kind: 'task', refId: t.id, title: t.title, categoryId: t.categoryId, style,
    chunks: chunkify(t.durationMin, BLOCK_MAX[p.blockStyle], t.splittable && canSplit(style)),
    window: 'any', urgency, minIdx, maxIdx, relaxedCap: t.priority === 1, lowPriority: t.priority === 4,
    restOk: style !== 'focus' || t.priority === 1,
  };
}
