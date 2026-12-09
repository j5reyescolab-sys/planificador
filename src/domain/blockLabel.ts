import type { CalendarEvent, Category, FixedSchedule, Goal, PlanBlock, Task } from './types';

export interface LabelCtx {
  goals: Goal[]; tasks: Task[]; fixed: FixedSchedule[]; events: CalendarEvent[];
  categories: Category[];
}

const FALLBACK: Record<string, string> = {
  break: 'Descanso', commute: 'Trayecto', meal: 'Comida', sleep: 'Dormir', free: 'Tiempo libre',
};

export function labelOf(b: PlanBlock, c: LabelCtx): string {
  if (b.source === 'goal') return c.goals.find((g) => g.id === b.refId)?.title ?? 'Objetivo';
  if (b.source === 'task') return c.tasks.find((t) => t.id === b.refId)?.title ?? 'Tarea';
  if (b.source === 'fixed') return c.fixed.find((f) => f.id === b.refId)?.title ?? 'Compromiso';
  if (b.source === 'event') return c.events.find((e) => e.id === b.refId)?.title ?? 'Evento';
  if (b.source === 'meal') return b.refId ?? 'Comida';
  return FALLBACK[b.source] ?? b.source;
}

const COLORS: Record<string, string> = {
  break: '#d6d3d1', commute: '#d6d3d1', meal: '#e7c9a9', sleep: '#9ca3af', free: '#e7e5e4',
};

export function colorOf(b: PlanBlock, cats: Category[]): string {
  return cats.find((c) => c.id === b.categoryId)?.color ?? COLORS[b.source] ?? '#a8a29e';
}
