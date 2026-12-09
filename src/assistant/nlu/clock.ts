import { toHHMM } from '../../domain/time';
import type { Cutter } from '../../domain/nlp/fold';

const NUM: Record<string, number> = { una: 1, un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6,
  siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
const N = `(\\d{1,2}|${Object.keys(NUM).join('|')})`;
const CLOCK = `${N}(?::(\\d{2})| y (media|cuarto)| menos (cuarto)| en punto)?`;
const PART = '(?: de la (manana|tarde|noche)| ?(am|pm))?';

/** Hora "a las seis y media" → minutos. Sin indicación, 1–7 se entienden de la tarde. */
function minutes(m: RegExpExecArray, at: number): number {
  const h0 = /^\d/.test(m[at]) ? +m[at] : NUM[m[at]];
  let min = m[at + 1] ? +m[at + 1] : 0;
  if (m[at + 2] === 'media') min = 30;
  if (m[at + 2] === 'cuarto') min = 15;
  let h = h0;
  const part = m[at + 4] ?? m[at + 5];
  if (m[at + 3]) { h -= 1; min = 45; }
  if (part === 'tarde' || part === 'noche' || part === 'pm') h = h < 12 ? h + 12 : h;
  else if (!part && h >= 1 && h <= 7) h += 12;
  return h * 60 + min;
}

export interface ClockHit { start?: number; end?: number; before?: number }

/** Extrae "de 10 a 12", "a las 5", "antes de las seis". Devuelve minutos desde las 00:00. */
export function takeClock(c: Cutter): ClockHit | null {
  let m = c.take(new RegExp(`\\b(?:antes de|hasta) las? ${CLOCK}${PART}\\b`));
  if (m) return { before: minutes(m, 1) };
  m = c.take(new RegExp(`\\bde ${CLOCK}${PART} a ${CLOCK}${PART}\\b`));
  if (m) {
    const s = minutes(m, 1);
    let e = minutes(m, 7);
    if (e <= s) e += 12 * 60;
    return { start: s, end: e };
  }
  m = c.take(new RegExp(`\\ba las? ${CLOCK}${PART}\\b`));
  if (m) return { start: minutes(m, 1) };
  return null;
}

export const hhmm = (min: number) => toHHMM(Math.min(min, 24 * 60 - 1));
