import type { EngineInput, PlanResult } from './engine';
import { planWithRelief } from './relax';
import { newId } from './ids';
import { labelOf, type LabelCtx } from './blockLabel';
import type { Change, Proposal } from './proposal';
import { blockSpan, toMin } from './time';
import type { CalendarEvent, DayLimit, PlanBlock } from './types';

const isWork = (b: PlanBlock) => b.source === 'goal' || b.source === 'task';
const endOf = (b: PlanBlock) => toMin(b.start) + blockSpan(b);
const slot = (b: PlanBlock) => ({ date: b.date, start: b.start, end: b.end });

/** Lo que no se puede mover: respondido, bloqueado por el usuario o ya empezado. */
export function isKept(b: PlanBlock, now: { date: string; minute: number }): boolean {
  if (!isWork(b)) return false;
  if (b.locked || b.status !== 'planned') return true;
  return b.date < now.date || (b.date === now.date && toMin(b.start) < now.minute);
}

const overlaps = (b: PlanBlock, e: CalendarEvent) => b.date === e.date
  && toMin(b.start) < toMin(e.end) && endOf(b) > toMin(e.start);

/** Huella de un conjunto de bloques: cambia si alguien los mueve, borra o responde. */
export function hashBlocks(bs: PlanBlock[]): string {
  return bs.map((b) => `${b.id}|${b.date}|${b.start}|${b.end}|${b.status}`).sort().join(';');
}

/** Compara el plan actual con el nuevo y lo expresa como cambios (mover, añadir, quitar). */
export function diffPlans(
  oldB: PlanBlock[], newB: PlanBlock[], label: (b: PlanBlock) => string,
): Change[] {
  const key = (b: PlanBlock) => `${b.source}|${b.refId}`;
  const sig = (b: PlanBlock) => `${b.date}|${b.start}|${b.end}`;
  const byTime = (a: PlanBlock, b: PlanBlock) =>
    a.date.localeCompare(b.date) || toMin(a.start) - toMin(b.start);
  const changes: Change[] = [];
  for (const k of new Set([...oldB, ...newB].map(key))) {
    let olds = oldB.filter((b) => key(b) === k).sort(byTime);
    let news = newB.filter((b) => key(b) === k).sort(byTime);
    const sameSlot = new Set(olds.map(sig).filter((s) => news.some((n) => sig(n) === s)));
    olds = olds.filter((b) => !sameSlot.has(sig(b)));
    news = news.filter((b) => !sameSlot.has(sig(b)));
    // Primero se emparejan los del mismo día (mover dentro del día), luego el resto por orden.
    const pairs: Array<[PlanBlock, PlanBlock]> = [];
    for (const o of [...olds]) {
      const n = news.find((x) => x.date === o.date);
      if (!n) continue;
      pairs.push([o, n]);
      olds.splice(olds.indexOf(o), 1);
      news.splice(news.indexOf(n), 1);
    }
    while (olds.length && news.length) pairs.push([olds.shift()!, news.shift()!]);
    for (const [o, n] of pairs) {
      changes.push({ type: 'move', title: label(o), from: slot(o), to: slot(n) });
    }
    for (const o of olds) changes.push({ type: 'remove', title: label(o), from: slot(o) });
    for (const n of news) changes.push({ type: 'add', title: label(n), to: slot(n) });
  }
  return changes.sort((a, b) => ('to' in a ? a.to : a.from).date
    .localeCompare('to' in b ? b.to.date : b.from.date));
}

export interface ReplanSpec {
  reason: string;
  origin: Proposal['origin'];
  addEvents?: CalendarEvent[];
  removeEventIds?: string[];
  addLimits?: DayLimit[];
}

export type ReplanOutcome =
  | { ok: true; proposal: Proposal; result: PlanResult }
  | { ok: false; result: PlanResult };

/**
 * Recalcula el plan desde ahora con los cambios pedidos (evento nuevo, evento cancelado,
 * tiempo perdido…) y devuelve la diferencia como propuesta. No escribe nada.
 */
export function buildProposal(
  base: Omit<EngineInput, 'keep'>, current: PlanBlock[], spec: ReplanSpec, ctx: LabelCtx,
): ReplanOutcome {
  const added = spec.addEvents ?? [];
  const gone = new Set(spec.removeEventIds ?? []);
  const events = [...base.events.filter((e) => !gone.has(e.id)), ...added];
  const started = (b: PlanBlock) => b.date < base.now.date
    || (b.date === base.now.date && toMin(b.start) < base.now.minute);
  // Un bloque fijado por el usuario que choca con un compromiso nuevo se vuelve a colocar.
  const keep = current.filter((b) => isKept(b, base.now)
    && !(b.status === 'planned' && b.locked && !started(b) && added.some((e) => overlaps(b, e))));
  const limits = [...(base.limits ?? []), ...(spec.addLimits ?? [])];
  const { result, notes } = planWithRelief({ ...base, events, limits, keep }, ctx.categories);
  if (result.status !== 'ok') return { ok: false, result };

  const keepIds = new Set(keep.map((b) => b.id));
  const removed = current.filter((b) => b.date >= base.now.date && !keepIds.has(b.id));
  const label = (b: PlanBlock) => labelOf(b, ctx);
  const changes = diffPlans(removed.filter(isWork), result.blocks.filter(isWork), label);
  return {
    ok: true, result,
    proposal: {
      id: newId('prop'), createdAt: new Date().toISOString(), origin: spec.origin,
      reason: spec.reason, status: 'pending', changes, removed, blocks: result.blocks,
      addEvents: added, removeEventIds: [...gone], addLimits: spec.addLimits ?? [],
      unplaced: result.unplaced.map((u) => `«${u.title}»: ${u.reason}.`),
      warnings: [...notes, ...result.warnings], baseHash: hashBlocks(removed),
    },
  };
}
