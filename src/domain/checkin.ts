import type { PlanBlock } from './types';
import { addDaysISO, blockSpan, toMin } from './time';
import type { Now } from './progress';

const worth = (b: PlanBlock) => b.source === 'goal' || b.source === 'task';
const endMin = (b: PlanBlock) => toMin(b.start) + blockSpan(b);

/** Una actividad de un día (puede estar partida en varios trozos): se pregunta una sola vez. */
export interface CheckinGroup {
  key: string;
  date: string;
  ids: string[];
  /** Primer bloque (sirve para el nombre y el color). */
  first: PlanBlock;
  start: string;
  end: string;
}

/**
 * Actividades de la última semana que ya terminaron del todo y siguen sin respuesta.
 * Lo más reciente primero. Una sesión partida en trozos se pregunta cuando acaba el último.
 */
export function dueCheckins(blocks: PlanBlock[], now: Now, lookbackDays = 7): CheckinGroup[] {
  const from = addDaysISO(now.date, -lookbackDays);
  const groups = new Map<string, PlanBlock[]>();
  for (const b of blocks.filter((x) => worth(x) && x.status === 'planned' && x.date >= from
    && x.date <= now.date)) {
    const key = `${b.source}|${b.refId}|${b.date}`;
    groups.set(key, [...(groups.get(key) ?? []), b]);
  }
  const over = (b: PlanBlock) => b.date < now.date || endMin(b) <= now.minute;
  return [...groups].filter(([, bs]) => bs.every(over)).map(([key, bs]) => {
    const sorted = [...bs].sort((a, b) => toMin(a.start) - toMin(b.start));
    return { key, date: sorted[0].date, ids: sorted.map((b) => b.id), first: sorted[0],
      start: sorted[0].start, end: sorted[sorted.length - 1].end };
  }).sort((a, b) => b.date.localeCompare(a.date) || toMin(b.end) - toMin(a.end));
}

/** Bloques que empiezan en los próximos `ahead` minutos (aviso de «toca ahora»). */
export function startingSoon(blocks: PlanBlock[], now: Now, ahead = 5): PlanBlock[] {
  return blocks.filter((b) => worth(b) && b.status === 'planned' && b.date === now.date
    && toMin(b.start) >= now.minute - 1 && toMin(b.start) <= now.minute + ahead);
}
