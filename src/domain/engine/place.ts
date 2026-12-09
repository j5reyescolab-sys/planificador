import type { PlanBlock, UserProfile } from '../types';
import { ceil15 } from '../time';
import { gapsOf, mkBlock, type DayState, type Iv } from './grid';
import { slotScore } from './score';
import type { Job } from './types';

interface Slot { start: number; len: number; tail: number }

export interface Ctx {
  profile: UserProfile;
  /** Fechas en que cada objetivo ya tiene sesión (una por día). */
  goalDates: Map<string, Set<string>>;
}

function capOf(day: DayState, job: Job, slackPct: number): number {
  if (job.relaxedCap) return Math.floor(day.free * (1 - slackPct / 200));
  if (job.lowPriority) return Math.floor(day.budget * 0.85);
  return day.budget;
}

function bestSlot(day: DayState, len: number, job: Job, ctx: Ctx, cap: number) {
  const brk = ctx.profile.breakMin;
  let best: (Slot & { score: number }) | null = null;
  for (const [a, b] of gapsOf(day.window, day.busy)) {
    for (let s = ceil15(a); s + len <= b; s += 15) {
      const tail = Math.min(brk, b - (s + len));
      if (day.used + len + tail > cap) continue;
      if (job.style === 'focus' && day.focusEnd !== undefined && s + len > day.focusEnd) continue;
      // Pegar las actividades a los bordes del hueco evita fragmentar el día.
      const edge = s === ceil15(a) || s + len === b ? 0.7 : 0;
      const score = slotScore(day, s, len, job, ctx.profile.chronotype) + edge;
      if (!best || score > best.score) best = { start: s, len, tail, score };
    }
  }
  return best;
}

/** Coloca todos los trozos del trabajo en un mismo día (sobre una copia del día). */
function planOnDay(day: DayState, job: Job, ctx: Ctx) {
  const sim: DayState = { ...day, busy: [...day.busy] };
  const cap = capOf(day, job, ctx.profile.slackPercent);
  const slots: Slot[] = [];
  let score = 0;
  for (const len of job.chunks) {
    const s = bestSlot(sim, len, job, ctx, cap);
    if (!s) return null;
    slots.push(s);
    score += s.score;
    sim.busy.push([s.start, s.start + len + s.tail] as Iv);
    sim.used += len + s.tail;
  }
  return { slots, score: score / slots.length };
}

function dayPenalty(day: DayState, job: Job, total: number): number {
  let pen = 2.5 * (day.used / Math.max(1, day.budget)) + job.urgency * 0.6 * day.index;
  if (job.style === 'focus') pen += 2 * Math.max(0, (day.focusMin + total - 240) / 240);
  return pen;
}

/** Elige el mejor día y hueco y lo confirma. Devuelve false si no cabe en ninguno. */
export function placeJob(days: DayState[], job: Job, ctx: Ctx): boolean {
  const total = job.chunks.reduce((a, b) => a + b, 0);
  const mine = ctx.goalDates.get(job.refId) ?? new Set<string>();
  let best: { day: DayState; slots: Slot[]; score: number } | null = null;
  for (const day of days) {
    if (day.index < job.minIdx || day.index > job.maxIdx || (day.isRest && !job.restOk)) continue;
    if (job.kind === 'goal' && mine.has(day.date)) continue;
    const r = planOnDay(day, job, ctx);
    if (!r) continue;
    let score = r.score - dayPenalty(day, job, total);
    if (job.kind === 'goal') {
      const near = days.filter((d) => mine.has(d.date) && Math.abs(d.index - day.index) === 1);
      score -= near.length * 1.5;
    }
    if (!best || score > best.score) best = { day, slots: r.slots, score };
  }
  if (!best) return false;
  const { day, slots } = best;
  for (const s of slots) {
    const x: Partial<PlanBlock> = { refId: job.refId, categoryId: job.categoryId };
    day.blocks.push(mkBlock(day.date, s.start, s.start + s.len, job.kind, x));
    const end = s.start + s.len;
    if (s.tail > 0) day.blocks.push(mkBlock(day.date, end, end + s.tail, 'break'));
    day.busy.push([s.start, s.start + s.len + s.tail]);
    day.used += s.len + s.tail;
    if (job.style === 'focus') day.focusMin += s.len;
  }
  if (job.kind === 'goal') ctx.goalDates.set(job.refId, mine.add(day.date));
  return true;
}
