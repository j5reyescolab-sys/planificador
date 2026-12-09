import { takeDate } from '../../domain/nlp/dates';
import { Cutter, fold } from '../../domain/nlp/fold';
import { parseQuickTask } from '../../domain/nlp/quickTask';
import { addDaysISO, fromISO, toHHMM, weekStartISO } from '../../domain/time';
import type { CategoryKind } from '../../domain/types';
import type { EventDraft } from '../types';
import { takeClock } from './clock';

const DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const D = DAYS.join('|');
const SPLIT = new RegExp(`\\s*[,;.]\\s*|\\s+luego\\s+|\\s+y\\s+(?=(?:el |la |los |las )?(?:${D}|hoy|manana)\\b)`, 'g');

/** Corta por el texto plegado (sin tildes) pero conserva el original. */
function pieces(text: string): string[] {
  const out: string[] = [];
  let last = 0;
  for (const m of fold(text).matchAll(SPLIT)) {
    out.push(text.slice(last, m.index));
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out.flatMap(splitAnd);
}

const HAS_DAY = new RegExp(`\\b(${D}|hoy|manana)\\b`);
/** «dentista el jueves y trabajo el viernes»: corta en la «y» si hay un día a cada lado. */
function splitAnd(piece: string): string[] {
  const f = fold(piece);
  for (const m of f.matchAll(/\s+y\s+/g)) {
    if (HAS_DAY.test(f.slice(0, m.index)) && HAS_DAY.test(f.slice(m.index + m[0].length))) {
      return [piece.slice(0, m.index), ...splitAnd(piece.slice(m.index + m[0].length))];
    }
  }
  return [piece];
}

export interface Missing { title: string; date: string; kind: CategoryKind }
export interface WeekParse { events: EventDraft[]; missing: Missing[]; skipped: number }

export const isWeekTalk = (text: string) => {
  const f = fold(text);
  const days = f.match(new RegExp(`\\b(${D})\\b`, 'g')) ?? [];
  const sem = /\b(esta semana|semana que viene|proxima semana|mi semana)\b/.test(f);
  return (sem && (days.length > 0 || /\btodos los dias\b/.test(f)))
    || (days.length >= 2 && /\b(a las|de \d{1,2}(:\d{2})? a \d)/.test(f));
};

/** «El lunes de 9 a 15, el martes dentista a las 5, de miércoles a viernes viaje todo el día». */
export function parseWeek(
  text: string, today: string, wake: string, sleep: string,
): WeekParse {
  const f = fold(text);
  const next = /\b(semana que viene|proxima semana)\b/.test(f);
  const thisMonday = weekStartISO(fromISO(today));
  const monday = next ? addDaysISO(thisMonday, 7) : thisMonday;
  const out: WeekParse = { events: [], missing: [], skipped: 0 };
  let carry: number[] = [];
  for (const clause of pieces(text).map((s) => s.trim()).filter(Boolean)) {
    const c = new Cutter(clause);
    c.take(/\b(?:esta semana|la semana que viene|semana que viene|proxima semana|mi semana)\b/);
    const idx = new Set<number>(carry);
    const range = c.take(new RegExp(`\\bde (${D}) a (${D})\\b`));
    if (range) {
      for (let i = DAYS.indexOf(range[1]); i <= DAYS.indexOf(range[2]); i++) idx.add(i);
    }
    for (let m = c.take(new RegExp(`\\b(?:el |los |las |la )?(${D})s?\\b`)); m;
      m = c.take(new RegExp(`\\b(?:el |los |las |la )?(${D})s?\\b`))) idx.add(DAYS.indexOf(m[1]));
    if (c.take(/\b(?:todos los dias|cada dia)\b/)) for (let i = 0; i < 7; i++) idx.add(i);
    const dates = [...idx].sort().map((i) => addDaysISO(monday, i));
    if (!dates.length) {
      const d = takeDate(c, today);
      if (d) dates.push(d);
    }
    const whole = !!c.take(/\btodo el dia\b/);
    const clock = takeClock(c);
    c.take(/\b(?:tengo|hay|voy a|tendre|estare)\b/);
    const q = parseQuickTask(c.raw, today);
    const title = q.title.replace(/^(?:que|de|a|el|la)\s+/i, '').trim();
    if (!title && dates.length) { carry = [...idx]; continue; }
    carry = [];
    if (!dates.length) continue;
    for (const date of dates) {
      if (date < today) { out.skipped++; continue; }
      const t = title || 'Compromiso';
      if (whole) {
        out.events.push({ title: t, date, start: wake, end: toHHMM(Math.min(1439,
          Number(sleep.slice(0, 2)) * 60 + Number(sleep.slice(3)) || 1439)), kind: q.kind });
      } else if (clock?.start !== undefined) {
        const end = clock.end ?? clock.start + (q.found.duration ? q.durationMin : 60);
        out.events.push({ title: t, date, start: toHHMM(clock.start),
          end: toHHMM(Math.min(end, 1439)), kind: q.kind });
      } else out.missing.push({ title: t, date, kind: q.kind });
    }
  }
  return out;
}
