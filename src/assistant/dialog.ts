import { fold } from '../domain/nlp/fold';
import { Cutter } from '../domain/nlp/fold';
import { parseQuickTask } from '../domain/nlp/quickTask';
import { understand } from './nlu/intents';
import { matchBy } from './nlu/match';
import { takeClock } from './nlu/clock';
import { agenda, dayName, freeSlots, goalStatus, slotsText, stats } from './queries';
import { complete, extend, remove, reschedule } from './reply/modify';
import { week, weekAnswer } from './reply/week';
import { create, event, eventReply, goalConfirm, moreTime, newGoal, protectedMsg } from './reply/plan';
import type { Context, Effect, Pending, Reply } from './types';
import type { World } from './world';

export const emptyContext = (): Context => ({ lastTaskIds: [], pending: null });

const HELP = 'Puedes decirme cosas como: «mañana tengo que editar dos vídeos y enviar una factura», '
  + '«¿qué tengo hoy?», «¿cuándo tengo un hueco de dos horas?», «pásalo al viernes», '
  + '«quiero entrenar 3 veces por semana», «he perdido dos horas, reorganiza».';

function fromPending(p: Pending, text: string, w: World): Reply | null {
  const f = fold(text);
  const i = understand(text, w.today);
  if (i.t === 'no') return { text: 'Vale, lo dejo como está.', pending: null };
  if (p.kind === 'confirm') {
    const yes = i.t === 'yes' || /^(si|vale|ok|claro)\b/.test(f);
    if (!yes) return null;
    let effect: Effect = p.effect;
    let msg = p.yes;
    if (effect.type === 'goalTime' && /sin (quitarme|tocar|modificar)/.test(f)) {
      effect = { ...effect, protectOthers: true };
      msg = protectedMsg;
    }
    return { text: msg, effect, pending: null };
  }
  if (p.kind === 'pick') {
    const n = /\b([1-9])\b/.exec(f);
    const opt = (n && p.options[+n[1] - 1]) || p.options.find((o) => f.includes(fold(o.label)))
      || matchBy(text, p.options.map((o) => ({ title: o.label, o })))[0]?.o;
    return opt ? { text: 'Hecho.', effect: opt.effect, pending: null } : null;
  }
  if (p.kind === 'weekMissing') return weekAnswer(text, p.ready, p.missing, w);
  if (p.kind === 'eventTime') {
    const clock = takeClock(new Cutter(text.startsWith('a las') ? text : `a las ${text}`));
    if (clock?.start === undefined) return null;
    const r = eventReply(p.title, p.date, clock.start, clock.end ?? clock.start + 60, p.ekind, w);
    return { ...r, pending: null };
  }
  const q = parseQuickTask(text, w.today);
  if (!q.found.duration) return null;
  return { ...goalConfirm(p.title, p.ekind, p.perWeek, q.durationMin) };
}

/** Un turno de conversación: texto del usuario → respuesta (+ acción real opcional). */
export function reply(text: string, w: World, ctx: Context): Reply {
  if (ctx.pending) {
    const r = fromPending(ctx.pending, text, w);
    if (r) return { ...r, pending: r.pending === undefined ? null : r.pending };
  }
  const i = understand(text, w.today);
  switch (i.t) {
    case 'yes': return { text: 'Perfecto. ¿Algo más?' };
    case 'no': return { text: 'De acuerdo.' };
    case 'help': return { text: HELP };
    case 'agenda': return { text: agenda(w, i.date), ctx: { lastDate: i.date } };
    case 'free': {
      const s = freeSlots(w, i.date, i.minMin);
      return { text: s.length ? `${dayName(i.date, w.today)} tienes libre: ${slotsText(s)}.`
        : `${dayName(i.date, w.today)} no tienes huecos así. ¿Miro otro día?` };
    }
    case 'goalStatus': {
      const g = matchBy(i.about, w.goals)[0];
      return g ? { text: goalStatus(w, g.id), ctx: { lastGoalId: g.id } } : { text: stats(w) };
    }
    case 'stats': return { text: stats(w) };
    case 'moreTime': return moreTime(i.about, i.protect, w);
    case 'newGoal': return newGoal(text, w);
    case 'reschedule': return reschedule(i.about, i.date, w, ctx);
    case 'extend': return extend(i.about, i.min, w, ctx);
    case 'complete': return complete(i.about, w, ctx);
    case 'remove': return remove(i.about, w, ctx);
    case 'reorganize': return { text: 'Recalculo tu semana desde ahora y te enseño los cambios.',
      effect: { type: 'reorganize', lostMin: i.lostMin } };
    case 'week': return week(i.text, w);
    case 'event': return event(text, w, ctx);
    default: return create(text, w, ctx);
  }
}
