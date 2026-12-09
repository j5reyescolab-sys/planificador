import { newId } from '../ids';
import { mealSpan } from '../meals';
import type { PlanBlock } from '../types';
import { DAY_MIN, addDaysISO, blockSpan, ceil15, toHHMM, toMin } from '../time';
import type { EngineInput } from './types';

export type Iv = [number, number];

export interface DayState {
  date: string;
  weekday: number;
  /** Posición entre los días planificables (0 = hoy). */
  index: number;
  isRest: boolean;
  window: Iv;
  busy: Iv[];
  blocks: PlanBlock[];
  /** Minutos libres de compromisos, comidas y trayectos. */
  free: number;
  /** Minutos que se pueden planificar (libres menos el margen para imprevistos). */
  budget: number;
  used: number;
  focusMin: number;
  /** Hora (min) a la que debe acabar lo que exige concentración, si hay límite ese día. */
  focusEnd?: number;
}

export function gapsOf(window: Iv, busy: Iv[]): Iv[] {
  const out: Iv[] = [];
  let cur = window[0];
  for (const [s, e] of [...busy].sort((a, b) => a[0] - b[0])) {
    if (s > cur) out.push([cur, Math.min(s, window[1])]);
    cur = Math.max(cur, e);
    if (cur >= window[1]) break;
  }
  if (cur < window[1]) out.push([cur, window[1]]);
  return out.filter(([a, b]) => b > a);
}

export const gapMin = (gaps: Iv[]) => gaps.reduce((a, [s, e]) => a + e - s, 0);
export const endOf = (b: PlanBlock) => toMin(b.start) + blockSpan(b);

export function mkBlock(
  date: string, s: number, e: number, source: PlanBlock['source'], extra: Partial<PlanBlock> = {},
): PlanBlock {
  return {
    id: newId('blk'), date, start: toHHMM(s), end: toHHMM(e), source,
    locked: false, status: 'planned', ...extra,
  };
}

/** Paso 1 del motor: por cada día, bloques fijos y huecos libres. */
export function buildDays(input: EngineInput): DayState[] {
  const { profile: p, fixed, events, keep, weekStart, now, limits = [] } = input;
  const wake = toMin(p.wakeTime);
  const sl = toMin(p.sleepTime);
  // Si te acuestas pasada la medianoche, el día acaba a las 24:00.
  const end = sl <= wake ? DAY_MIN : sl;
  const days: DayState[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDaysISO(weekStart, i);
    if (date < now.date) continue;
    const start = date === now.date ? Math.max(wake, ceil15(now.minute)) : wake;
    const window: Iv = [start, Math.max(start, end)];
    const busy: Iv[] = [];
    const blocks: PlanBlock[] = [];
    const add = (s: number, e: number, source: PlanBlock['source'], x: Partial<PlanBlock>) => {
      const a = Math.max(0, s);
      const b = Math.min(DAY_MIN, e);
      if (b <= a) return;
      busy.push([a, b]);
      blocks.push(mkBlock(date, a, b, source, x));
    };
    for (const f of fixed.filter((x) => x.days.includes(i))) {
      const s = toMin(f.start);
      const e = toMin(f.end) <= s ? DAY_MIN : toMin(f.end);
      add(s, e, 'fixed', { refId: f.id, categoryId: f.categoryId, locked: true });
      if (f.commuteMin) {
        add(s - f.commuteMin, s, 'commute', { refId: f.id, locked: true });
        add(e, e + f.commuteMin, 'commute', { refId: f.id, locked: true });
      }
    }
    for (const ev of events.filter((x) => x.date === date)) {
      const s = toMin(ev.start);
      add(s, toMin(ev.end) <= s ? DAY_MIN : toMin(ev.end), 'event',
        { refId: ev.id, categoryId: ev.categoryId, locked: true });
    }
    const ivs = (src: PlanBlock['source']): Iv[] => blocks.filter((b) => b.source === src)
      .map((b): Iv => [toMin(b.start), endOf(b)]);
    const hard = [...ivs('fixed'), ...ivs('event')];
    for (const m0 of p.meals) {
      const ov = limits.filter((l) => l.date === date && l.kind === 'mealAt' && l.meal === m0.name)
        .pop();
      const m = ov ? { ...m0, start: ov.time } : m0;
      const span = mealSpan(m, hard, ivs('commute'));
      if (span) add(span[0], span[1], 'meal', { refId: m.name, locked: true });
    }
    for (const k of keep.filter((x) => x.date === date)) {
      busy.push([toMin(k.start), endOf(k)]);
    }
    const ends = limits.filter((l) => l.date === date && l.kind === 'focusEnd')
      .map((l) => toMin(l.time));
    const focusEnd = ends.length ? Math.min(...ends) : undefined;
    const free = gapMin(gapsOf(window, busy));
    days.push({
      date, weekday: i, index: days.length, isRest: p.restDays.includes(i), window, busy,
      blocks, free, budget: Math.floor(free * (1 - p.slackPercent / 100)), used: 0, focusMin: 0,
      focusEnd,
    });
  }
  return days;
}
