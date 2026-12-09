import { blockSpan, formatHours, fromISO, addDaysISO, weekStartISO } from '../domain/time';
import { labelOf } from '../domain/blockLabel';
import { buildDays, gapsOf } from '../domain/engine/grid';
import { goalWeek, goalHistory, weekStreak } from '../domain/progress';
import type { World } from './world';

export const dayName = (date: string, today: string) =>
  date === today ? 'hoy' : date === addDaysISO(today, 1) ? 'mañana'
    : fromISO(date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

/** Qué hay un día: eventos, objetivos y tareas planificadas, en orden. */
export function agenda(w: World, date: string): string {
  const items = w.blocks
    .filter((b) => b.date === date && ['goal', 'task', 'event', 'fixed'].includes(b.source))
    .sort((a, b) => a.start.localeCompare(b.start));
  const ctx = { goals: w.goals, tasks: w.tasks, fixed: w.fixed, events: w.events,
    categories: w.categories };
  const due = w.tasks.filter((t) => t.deadline === date && t.status !== 'done'
    && !items.some((b) => b.refId === t.id));
  if (!items.length && !due.length) return `No tienes nada planificado ${dayName(date, w.today)}.`;
  const lines = items.map((b) => `${b.start}–${b.end} ${labelOf(b, ctx)}`);
  const work = items.filter((b) => b.source === 'goal' || b.source === 'task');
  const total = work.reduce((a, b) => a + blockSpan(b), 0);
  let out = `${dayName(date, w.today)[0].toUpperCase()}${dayName(date, w.today).slice(1)}: `
    + lines.join('; ') + '.';
  if (total) out += ` En total ${formatHours(total)} de trabajo y objetivos.`;
  if (due.length) out += ` Vencen: ${due.map((t) => t.title).join(', ')}.`;
  return out;
}

/** Huecos libres de un día (≥ minMin), descontando compromisos, eventos y lo ya planificado. */
export function freeSlots(w: World, date: string, minMin = 30): Array<[number, number]> {
  const ws = weekStartISO(fromISO(date));
  const keep = w.blocks.filter((b) => b.source === 'goal' || b.source === 'task');
  const days = buildDays({ profile: w.profile, fixed: w.fixed, goals: [], tasks: [],
    events: w.events, limits: w.limits, categories: w.categories, weekStart: ws,
    now: { date: w.today, minute: w.nowMin }, keep });
  const d = days.find((x) => x.date === date);
  return d ? gapsOf(d.window, d.busy).filter(([s, e]) => e - s >= minMin) : [];
}

export function goalStatus(w: World, goalId: string): string {
  const g = w.goals.find((x) => x.id === goalId);
  if (!g) return 'No encuentro ese objetivo.';
  const now = { date: w.today, minute: w.nowMin };
  const wk = goalWeek(g, w.blocks, w.weekStart, now);
  const streak = weekStreak(goalHistory(g, w.blocks, 8, now), now);
  const planned = w.blocks.filter((b) => b.source === 'goal' && b.refId === g.id
    && b.date >= w.weekStart && b.date < addDaysISO(w.weekStart, 7));
  const mins = planned.reduce((a, b) => a + blockSpan(b), 0);
  return `${g.title}: llevas ${wk.done} de ${wk.target} sesiones esta semana`
    + (wk.upcoming ? ` y te quedan ${wk.upcoming} por delante` : '')
    + `. Tienes reservadas ${formatHours(mins)}.`
    + (streak > 1 ? ` Racha: ${streak} semanas cumpliendo.` : '');
}

export function stats(w: World): string {
  const now = { date: w.today, minute: w.nowMin };
  const act = w.goals.filter((g) => g.active);
  if (!act.length) return 'Aún no tienes objetivos. Dime, por ejemplo: «quiero entrenar 3 veces por semana».';
  const parts = act.map((g) => {
    const wk = goalWeek(g, w.blocks, w.weekStart, now);
    return `${g.title} ${wk.done}/${wk.target}`;
  });
  const done = w.tasks.filter((t) => t.status === 'done').length;
  const open = w.tasks.filter((t) => t.status !== 'done').length;
  return `Esta semana: ${parts.join(', ')}. Tareas: ${done} hechas y ${open} pendientes.`;
}

export const slotsText = (slots: Array<[number, number]>) => slots
  .map(([s, e]) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
    + `–${String(Math.floor(e / 60)).padStart(2, '0')}:${String(e % 60).padStart(2, '0')}`)
  .join(', ');
