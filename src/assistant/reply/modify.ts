import { fold } from '../../domain/nlp/fold';
import { formatHours } from '../../domain/time';
import { dayName } from '../queries';
import { matchBy, refersBack } from '../nlu/match';
import type { Context, Effect, Reply } from '../types';
import type { World } from '../world';

const open = (w: World) => w.tasks.filter((t) => t.status !== 'done');

/** Tareas a las que se refiere la frase (por nombre o por «lo/eso» = lo último mencionado). */
function targets(said: string, w: World, ctx: Context) {
  const byName = matchBy(said, open(w));
  if (byName.length && !refersBack(said)) return byName.slice(0, 1);
  const last = open(w).filter((t) => ctx.lastTaskIds.includes(t.id));
  if (last.length) return refersBack(said) || !byName.length ? last : byName.slice(0, 1);
  return byName.slice(0, 1);
}

const NONE: Reply = { text: 'No sé a qué tarea te refieres. Dime su nombre, por ejemplo: '
  + '«pasa enviar factura al viernes».' };

/** Si hay varias candidatas pregunta; si hay una la usa. */
function resolve(
  said: string, w: World, ctx: Context, build: (ids: string[]) => Effect, verb: string,
): Reply | string[] {
  const ts = targets(said, w, ctx);
  if (!ts.length) return NONE;
  if (ts.length === 1 || !refersBack(said)) return ts.map((t) => t.id).slice(0, 1);
  return { text: `¿A cuál te refieres para ${verb}?`, quick: [...ts.map((t) => t.title), 'Todas'],
    pending: { kind: 'pick', options: [...ts.map((t) => ({ label: t.title, effect: build([t.id]) })),
      { label: 'Todas', effect: build(ts.map((t) => t.id)) }] } };
}

export function reschedule(said: string, date: string, w: World, ctx: Context): Reply {
  const build = (ids: string[]): Effect => ({ type: 'rescheduleTask', taskIds: ids, notBefore: date });
  const r = resolve(said, w, ctx, build, 'moverla');
  if (!Array.isArray(r)) return r;
  const names = w.tasks.filter((t) => r.includes(t.id)).map((t) => t.title).join(', ');
  return { text: `Hecho: «${names}» pasa a ${dayName(date, w.today)}. Te enseño cómo queda el plan.`,
    effect: build(r), ctx: { lastTaskIds: r, lastDate: date } };
}

export function extend(said: string, min: number, w: World, ctx: Context): Reply {
  const build = (ids: string[]): Effect => ({ type: 'extendTask', taskIds: ids, extraMin: min });
  const r = resolve(said, w, ctx, build, 'ampliarla');
  if (!Array.isArray(r)) return r;
  const t = w.tasks.find((x) => x.id === r[0])!;
  return { text: `Vale: «${t.title}» pasa de ${formatHours(t.durationMin)} a `
    + `${formatHours(t.durationMin + min)}. Busco hueco.`, effect: build(r),
  ctx: { lastTaskIds: r } };
}

export function complete(said: string, w: World, ctx: Context): Reply {
  const ts = targets(said, w, ctx);
  if (ts.length) {
    return { text: `Marcada como hecha: «${ts[0].title}». ¡Bien!`,
      effect: { type: 'completeTask', taskIds: [ts[0].id] }, ctx: { lastTaskIds: [ts[0].id] } };
  }
  const g = matchBy(fold(said), w.goals.filter((x) => x.active))[0];
  if (g) {
    return { text: `Apuntado: hoy has hecho «${g.title}». ¡Constancia!`,
      effect: { type: 'completeGoalToday', goalId: g.id }, ctx: { lastGoalId: g.id } };
  }
  return NONE;
}

export function remove(said: string, w: World, ctx: Context): Reply {
  const ts = targets(said, w, ctx);
  if (!ts.length) return NONE;
  const effect: Effect = { type: 'deleteTask', taskIds: ts.map((t) => t.id) };
  return { text: `¿Borro ${ts.length > 1 ? 'estas tareas' : 'esta tarea'}: `
    + `${ts.map((t) => `«${t.title}»`).join(', ')}?`, quick: ['Sí', 'No'],
  pending: { kind: 'confirm', effect, yes: 'Borrada. Ya no la verás en tu plan.' } };
}
