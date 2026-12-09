import { blockSpan, formatHours, toHHMM, toMin } from '../../../domain/time';
import { colorOf, labelOf, type LabelCtx } from '../../../domain/blockLabel';
import type { PlanBlock } from '../../../domain/types';

const MINOR = 'border-transparent py-0.5 text-xs text-stone-400';
const CARD = 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900/60';

/** ✓ verde = lo hice · ✗ rojo = no lo hice. Pulsar otra vez lo deja sin responder. */
function MarkButtons({ b, label, onMark }: {
  b: PlanBlock; label: string; onMark: (b: PlanBlock, s: PlanBlock['status']) => void;
}) {
  const btn = (on: boolean, color: string) => `h-7 w-7 rounded-full border text-sm font-bold
    transition ${on ? `${color} border-transparent text-white`
      : 'border-stone-300 text-stone-400'}`;
  const toggle = (s: 'done' | 'skipped') => onMark(b, b.status === s ? 'planned' : s);
  return (
    <span className="flex gap-1">
      <button type="button" className={btn(b.status === 'done', 'bg-green-600')}
        aria-label={`Hecho: ${label}`} aria-pressed={b.status === 'done'}
        onClick={() => toggle('done')}>✓</button>
      <button type="button" className={btn(b.status === 'skipped', 'bg-red-600')}
        aria-label={`No hecho: ${label}`} aria-pressed={b.status === 'skipped'}
        onClick={() => toggle('skipped')}>✗</button>
    </span>
  );
}

interface Row { key: string; block?: PlanBlock; freeMin?: number; start: string; end: string }

/** Intercala los huecos sin planificar entre los bloques del día. */
function rowsOf(blocks: PlanBlock[], wake: string, sleep: string): Row[] {
  const sorted = [...blocks].sort((a, b) => toMin(a.start) - toMin(b.start));
  const rows: Row[] = [];
  let cursor = toMin(wake);
  const dayEnd = toMin(sleep) <= toMin(wake) ? 1440 : toMin(sleep);
  for (const b of sorted) {
    const s = toMin(b.start);
    if (s - cursor >= 20) {
      rows.push({ key: `f${cursor}`, freeMin: s - cursor, start: toHHMM(cursor), end: b.start });
    }
    rows.push({ key: b.id, block: b, start: b.start, end: b.end });
    cursor = Math.max(cursor, s + blockSpan(b));
  }
  if (dayEnd - cursor >= 20) {
    rows.push({
      key: 'fend', freeMin: dayEnd - cursor, start: toHHMM(cursor), end: toHHMM(dayEnd),
    });
  }
  return rows;
}

export function PlanTimeline({ blocks, ctx, wake, sleep, nextId, onMark }: {
  blocks: PlanBlock[]; ctx: LabelCtx; wake: string; sleep: string; nextId?: string;
  onMark: (b: PlanBlock, status: PlanBlock['status']) => void;
}) {
  return (
    <ol className="relative space-y-1.5 border-l border-stone-200 pl-5 dark:border-stone-800">
      {rowsOf(blocks, wake, sleep).map((r) => {
        if (!r.block) {
          return (
            <li key={r.key} className="py-1 text-xs text-stone-400">
              <span className="mr-2 font-mono">{r.start}</span>
              Tiempo libre · {formatHours(r.freeMin!)}
            </li>
          );
        }
        const b = r.block;
        const actionable = b.source === 'goal' || b.source === 'task';
        const done = b.status === 'done';
        const missed = b.status === 'skipped';
        const minor = b.source === 'break' || b.source === 'commute';
        return (
          <li key={r.key} className={`relative rounded-xl border px-3 py-2 ${minor ? MINOR : CARD}
            ${b.id === nextId ? 'ring-2 ring-stone-800/70 dark:ring-stone-200/70' : ''}`}>
            {!minor && (
              <span className="absolute inset-y-2 left-0 w-1 rounded-full"
                style={{ background: colorOf(b, ctx.categories) }} />
            )}
            <div className="flex items-center gap-3 pl-1">
              {actionable && <MarkButtons b={b} label={labelOf(b, ctx)} onMark={onMark} />}
              <div className={`flex-1 ${done || missed ? 'line-through opacity-50' : ''}`}>
                <div className={minor ? '' : 'text-sm font-medium'}>{labelOf(b, ctx)}</div>
                {!minor && (
                  <div className="text-xs text-stone-500">
                    {r.start}–{r.end} · {formatHours(blockSpan(b))}
                  </div>
                )}
              </div>
              {b.id === nextId && (
                <span className="text-[10px] uppercase text-stone-500">Siguiente</span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
