import { takeDate } from '../../domain/nlp/dates';
import { Cutter, fold } from '../../domain/nlp/fold';
import { isWeekTalk } from './week';

export type Intent =
  | { t: 'yes' } | { t: 'no' } | { t: 'help' }
  | { t: 'agenda'; date: string }
  | { t: 'free'; date: string; minMin: number }
  | { t: 'goalStatus'; about: string }
  | { t: 'stats' }
  | { t: 'moreTime'; about: string; protect: boolean }
  | { t: 'newGoal'; text: string }
  | { t: 'reschedule'; date: string; about: string }
  | { t: 'extend'; min: number; about: string }
  | { t: 'complete'; about: string }
  | { t: 'remove'; about: string }
  | { t: 'reorganize'; lostMin?: number }
  | { t: 'event'; text: string }
  | { t: 'week'; text: string }
  | { t: 'create' };

const WORDS: Record<string, number> = { una: 1, un: 1, dos: 2, tres: 3, cuatro: 4 };
const YES = /^(si|sii+|vale|ok|okey|claro|perfecto|de acuerdo|hazlo|adelante|confirmo|dale|venga)\b/;
const NO = /^(no|cancela\w*|olvidalo|deja|nada|para|dejalo)\b/;

/** Clasifica una frase en una intención. Devuelve el texto plegado para extraer más datos. */
export function understand(text: string, today: string): Intent {
  const f = fold(text).trim();
  const date = () => takeDate(new Cutter(text), today) ?? today;
  const has = (re: RegExp) => re.test(f);
  if (YES.test(f) && f.length < 60 && !has(/\bpero\b/)) return { t: 'yes' };
  if (NO.test(f) && f.length < 40) return { t: 'no' };
  if (has(/^(ayuda|que puedes hacer|que sabes hacer)/)) return { t: 'help' };
  if (has(/\b(reorganiza|replanifica|reajusta|reordena)\w*|\b(he perdido|perdi|me he retrasado)\b/)) {
    const m = /\b(\d+|una|dos|tres|cuatro)\s*horas?\b/.exec(f);
    return { t: 'reorganize', lostMin: m ? (WORDS[m[1]] ?? +m[1]) * 60 : undefined };
  }
  if (has(/\b(hueco|huecos|libre|libres|disponible|tiempo para)\b/)
    && has(/\b(tengo|hay|busca|dime|cuando|que)\b/)) {
    const m = /\b(\d+|una|dos|tres)\s*horas?\b/.exec(f);
    return { t: 'free', date: date(), minMin: m ? (WORDS[m[1]] ?? +m[1]) * 60 : 30 };
  }
  if (has(/\b(que tengo|que hay|mi agenda|agenda|mi dia|mi plan|como esta (mi )?(dia|manana|semana))\b/)
    && !has(/\btengo que\b/)) return { t: 'agenda', date: date() };
  if (has(/\b(como voy|cuanto llevo|cuantas veces|progreso|estadisticas|racha)\b/)) {
    const about = f.replace(/.*\b(con|de|en|mi|el|la)\s+/, '');
    return has(/\b(progreso|estadisticas|racha)\b/) && !has(/\b(con|de) \w+/)
      ? { t: 'stats' } : { t: 'goalStatus', about };
  }
  const more = /\bmas tiempo (?:a|al|para|en|con)\s+(?:mi |el |la |los |las )?(.+)/.exec(f);
  if (more) return { t: 'moreTime', about: more[1].replace(/\s*(pero|,).*$/, ''),
    protect: /sin quitarme|sin tocar/.test(f) };
  if (has(/\b(\d+|una|dos|tres|cuatro|cinco|seis|siete)\s+veces (por|a la|cada|al) (semana|mes)\b/))
    return { t: 'newGoal', text };
  if (isWeekTalk(text) && !has(/\b(que tengo|que hay)\b/)) return { t: 'week', text };
  if (has(/\b(pasa|pasalo|pasala|mueve|muevelo|muevela|cambia|cambialo|aplaza\w*|retrasa\w*)\b/)
    && !has(/\ba las\b/)) return { t: 'reschedule', date: date(), about: f };
  if (has(/\b(anade|suma|ponle|dale|necesito)\b.*\b(otra hora|\d+ (horas?|min\w*)|media hora|mas)\b/)
    && !has(/\bobjetivo\b/)) {
    const m = /\b(\d+|una|dos|tres)\s*(hora|horas|min|minutos)\b/.exec(f);
    const n = m ? (WORDS[m[1]] ?? +m[1]) : 1;
    return { t: 'extend', min: !m ? (has(/media hora/) ? 30 : 60) : /^h/.test(m[2]) ? n * 60 : n,
      about: f };
  }
  if (has(/\b(termine|terminado|he acabado|ya he|he hecho|he entrenado|he completado|marca\w*)\b/)
    && !has(/\b(tengo que|quiero)\b/)) return { t: 'complete', about: f };
  if (has(/\b(borra|borrala|borralo|elimina\w*|quita|quitala|quitalo|cancela)\b/))
    return { t: 'remove', about: f };
  if (has(/\ba las\b|\bde \d{1,2}(:\d{2})? a \d{1,2}\b|\b(reunion|cita|quedada|medico|dentista)\b/)
    && !has(/\btengo que\b.*\b(editar|enviar|comprar)\b/)) return { t: 'event', text };
  return { t: 'create' };
}
