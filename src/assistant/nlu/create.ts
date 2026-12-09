import { takeDate } from '../../domain/nlp/dates';
import { Cutter, fold } from '../../domain/nlp/fold';
import { parseQuickTask } from '../../domain/nlp/quickTask';
import { newId } from '../../domain/ids';
import type { Draft } from '../types';
import type { DayLimit } from '../../domain/types';
import { hhmm, takeClock } from './clock';
import { splitSentences } from './split';

const COUNT: Record<string, number> = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };
const NOT_THING = /^(hora|horas|minuto|minutos|min|veces|dias|dia|semanas?|meses)$/;
const DEFAULT_MIN: Record<string, number> = { sport: 60, project: 60, work: 60, study: 60,
  home: 30, health: 45, learning: 30, social: 60, leisure: 60 };
const STOP_WORK = /\b(?:terminar|acabar|dejar|parar|salir)(?: de)? (?:trabajar|currar)\b/;

export interface Created { drafts: Draft[]; limits: Omit<DayLimit, 'id'>[] }

/** «dos vídeos» → 2 tareas «Editar vídeo (1/2)», «(2/2)». */
function expand(d: Omit<Draft, 'key'>, clause: string): Draft[] {
  const m = /\b(dos|tres|cuatro|cinco|seis)\s+([a-zñ]+)/i.exec(fold(clause));
  const raw = m ? /\b(?:dos|tres|cuatro|cinco|seis)\s+([a-zñáéíóúü]+)/i.exec(clause) : null;
  if (!m || !raw || NOT_THING.test(m[2]) || !m[2].endsWith('s')) return [{ ...d, key: newId('d') }];
  const n = COUNT[m[1]];
  const single = raw[1].replace(/s$/, '');
  const base = d.title.replace(new RegExp(`\\b${m[1]}\\s+${raw[1]}`, 'i'), single)
    .replace(/\s+/g, ' ');
  return Array.from({ length: n }, (_, i) => ({
    ...d, key: newId('d'), title: `${base} (${i + 1}/${n})`,
  }));
}

/** Frase larga → varias tareas con la fecha de su frase + límites del día («antes de las seis»). */
export function parseCreate(text: string, today: string, ctxDate?: string): Created {
  const drafts: Draft[] = [];
  const limits: Created['limits'] = [];
  let date = ctxDate;
  for (const clauses of splitSentences(text)) {
    const c = new Cutter(clauses.join(' ; '));
    const d = takeDate(c, today);
    const shared = d ?? undefined;
    const exact = shared && !/\b(para|antes de|hasta)\b/.test(fold(clauses.join(' ')));
    const parts = c.raw.split(' ; ');
    for (const part of parts) {
      const f = fold(part);
      if (STOP_WORK.test(f)) {
        const pc = new Cutter(part);
        const clock = takeClock(pc);
        if (clock?.before) {
          limits.push({ date: shared ?? date ?? today, kind: 'focusEnd', time: hhmm(clock.before) });
        }
        continue;
      }
      const q = parseQuickTask(part, today);
      if (!q.title) continue;
      const base = { title: q.title, durationMin: q.found.duration ? q.durationMin
        : DEFAULT_MIN[q.kind] ?? 30, priority: q.priority, kind: q.kind,
        recurrence: q.recurrence, deadline: q.deadline ?? shared,
        notBefore: exact ? shared : undefined };
      drafts.push(...expand(base, part));
    }
    if (shared) date = shared;
  }
  return { drafts, limits };
}
