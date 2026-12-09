import { formatHours } from '../../domain/time';
import { Cutter, fold } from '../../domain/nlp/fold';
import { takeDate } from '../../domain/nlp/dates';
import { parseQuickTask } from '../../domain/nlp/quickTask';
import { matchBy } from '../nlu/match';
import { hhmm, takeClock } from '../nlu/clock';
import { parseCreate } from '../nlu/create';
import { dayName } from '../queries';
import type { Context, Effect, Reply } from '../types';
import type { World } from '../world';
import type { CategoryKind } from '../../domain/types';

export function create(text: string, w: World, ctx: Context): Reply {
  const { drafts, limits } = parseCreate(text, w.today, ctx.lastDate);
  if (!drafts.length && !limits.length) {
    return { text: 'No he entendido qué quieres hacer. Prueba con «mañana tengo que enviar una '
      + 'factura y entrenar una hora» o pregunta «¿qué tengo hoy?».' };
  }
  if (!drafts.length) {
    return { text: `Entendido: ese día terminarás de trabajar antes de las ${limits[0].time}. ¿Lo aplico?`,
      quick: ['Sí', 'No'], pending: { kind: 'confirm', effect: { type: 'createTasks', drafts, limits },
        yes: 'Hecho. Lo tendré en cuenta al colocar tu trabajo.' } };
  }
  const lim = limits.length ? ` Y ese día terminarás de trabajar antes de las ${limits[0].time}.` : '';
  return { text: `He detectado ${drafts.length} ${drafts.length > 1 ? 'tareas' : 'tarea'}.${lim}`
    + ' Revísalas y acepta.', card: { kind: 'drafts', drafts, limits, status: 'open' },
  ctx: { lastDate: drafts[0].deadline ?? ctx.lastDate } };
}

export function event(text: string, w: World, ctx: Context): Reply {
  const c = new Cutter(text);
  const date = takeDate(c, w.today) ?? ctx.lastDate ?? w.today;
  const clock = takeClock(c);
  const q = parseQuickTask(c.raw, w.today);
  const title = q.title.replace(/^(tengo|hay|que)\s+/i, '') || 'Evento';
  if (clock?.start === undefined) {
    return { text: `¿A qué hora es «${title}» ${dayName(date, w.today)}?`,
      pending: { kind: 'eventTime', title, date, ekind: q.kind } };
  }
  const end = clock.end ?? clock.start + (q.found.duration ? q.durationMin : 60);
  return eventReply(title, date, clock.start, end, q.kind, w);
}

export function eventReply(
  title: string, date: string, s: number, e: number, kind: CategoryKind, w: World,
): Reply {
  return { text: `Apuntado: «${title}» ${dayName(date, w.today)} de ${hhmm(s)} a ${hhmm(e)}. `
    + 'Miro si hay que mover algo.',
  effect: { type: 'createEvent', event: { title, date, start: hhmm(s), end: hhmm(e), kind } },
  ctx: { lastDate: date } };
}

export function newGoal(text: string, w: World): Reply {
  const f = fold(text);
  const m = /\b(\d+|una|dos|tres|cuatro|cinco|seis|siete)\s+veces/.exec(f)!;
  const n = ({ una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7 } as Record<string, number>)[m[1]]
    ?? +m[1];
  const q = parseQuickTask(text.replace(/\b\S+\s+veces (por|a la|cada|al) (semana|mes)\b/i, ''), w.today);
  const title = q.title.replace(/^(que|voy a|empezar a)\s+/i, '') || 'Hábito';
  if (!q.found.duration) {
    return { text: `¿Cuánto dura cada sesión de «${title}»?`, quick: ['30 min', '1 hora', '2 horas'],
      pending: { kind: 'goalDetails', title, ekind: q.kind, perWeek: n } };
  }
  return goalConfirm(title, q.kind, n, q.durationMin);
}

export function goalConfirm(title: string, kind: CategoryKind, perWeek: number, min: number): Reply {
  const effect: Effect = { type: 'createGoal', title, kind, minutes: min, perWeek,
    protected: kind === 'sport' };
  return { text: `¿Creo el objetivo «${title}»: ${perWeek} ${perWeek > 1 ? 'veces' : 'vez'} por semana, `
    + `${formatHours(min)} cada vez?`, quick: ['Sí', 'No'],
  pending: { kind: 'confirm', effect, yes: 'Objetivo creado. Busco los mejores huecos.' } };
}

export function moreTime(about: string, protect: boolean, w: World): Reply {
  const g = matchBy(about, w.goals.filter((x) => x.active))[0];
  if (!g) return { text: 'No encuentro ese objetivo. Dime su nombre tal como aparece en tu perfil.' };
  const cur = g.minutesPerSession * g.sessionsPerWeek;
  const target = Math.ceil((cur * 1.5) / 60) * 60;
  const perWeek = Math.min(14, Math.ceil(target / g.minutesPerSession));
  const effect: Effect = { type: 'goalTime', goalId: g.id, perWeek, protectOthers: protect };
  return { text: `Actualmente tienes ${formatHours(cur)} reservadas a «${g.title}». `
    + `¿Quieres aumentarlas a ${formatHours(perWeek * g.minutesPerSession)}?`,
  quick: ['Sí', 'Sí, sin quitarme los entrenamientos', 'No'], ctx: { lastGoalId: g.id },
  pending: { kind: 'confirm', effect, yes: protect ? protectedMsg : 'Perfecto. Busco huecos.' } };
}
export const protectedMsg = 'Perfecto. Voy a buscar horas adicionales sin modificar tus '
  + 'entrenamientos ni tus descansos.';
