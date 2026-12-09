import { takeClock } from '../nlu/clock';
import { parseWeek, type Missing } from '../nlu/week';
import { Cutter } from '../../domain/nlp/fold';
import { dayName } from '../queries';
import type { EventDraft, Reply } from '../types';
import type { World } from '../world';

const line = (e: EventDraft, w: World) => `${dayName(e.date, w.today)} ${e.start}–${e.end} ${e.title}`;

/** Cuando ya no falta ninguna hora: lo apunta todo y pide recolocar la semana. */
export function finish(events: EventDraft[], w: World, skipped = 0): Reply {
  if (!events.length) {
    return { text: 'No he encontrado ningún compromiso con día y hora. Prueba: «el lunes de 9 a '
      + '15, el martes dentista a las 5».', pending: null };
  }
  const old = skipped ? ` (${skipped} de días ya pasados los he dejado fuera)` : '';
  return { text: `Apunto ${events.length} compromiso${events.length > 1 ? 's' : ''}${old}: `
    + `${events.map((e) => line(e, w)).join('; ')}. Recoloco el resto de tu semana y te enseño `
    + 'los cambios.', effect: { type: 'createEvents', events }, pending: null };
}

const ask = (m: Missing, w: World) => `¿A qué hora es «${m.title}» ${dayName(m.date, w.today)}?`;

export function week(text: string, w: World): Reply {
  const r = parseWeek(text, w.today, w.profile.wakeTime, w.profile.sleepTime);
  if (!r.missing.length) return finish(r.events, w, r.skipped);
  return { text: ask(r.missing[0], w), pending: { kind: 'weekMissing', ready: r.events,
    missing: r.missing } };
}

/** Respuesta a «¿a qué hora es…?»: coloca ese compromiso y sigue con el siguiente. */
export function weekAnswer(
  text: string, ready: EventDraft[], missing: Missing[], w: World,
): Reply | null {
  const clock = takeClock(new Cutter(/^\d|^de /i.test(text) ? `a las ${text}` : text));
  if (clock?.start === undefined) return null;
  const [m, ...rest] = missing;
  const hh = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  const ev: EventDraft = { title: m.title, date: m.date, start: hh(clock.start),
    end: hh(Math.min(clock.end ?? clock.start + 60, 1439)), kind: m.kind };
  const all = [...ready, ev];
  if (!rest.length) return finish(all, w);
  return { text: ask(rest[0], w), pending: { kind: 'weekMissing', ready: all, missing: rest } };
}
