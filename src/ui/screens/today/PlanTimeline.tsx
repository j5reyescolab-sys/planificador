import { blockSpan, formatHours, toHHMM, toMin } from '../../../domain/time';
import { colorOf, labelOf, type LabelCtx } from '../../../domain/blockLabel';
import type { PlanBlock } from '../../../domain/types';

const MINOR = 'border-transparent py-0.5 text-xs text-stone-400';
const CARD = 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900/60';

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

export function PlanTimeline({ blocks, ctx, wake, sleep, nextId, onToggle }: {
  blocks: PlanBlock[]; ctx: LabelCtx; wake: string; sleep: string; nextId?: string;
  onToggle: (b: PlanBlock) => void;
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
        const minor = b.source === 'break' || b.source === 'commute';
        return (
          <li key={r.key} className={`relative rounded-xl border px-3 py-2 ${minor ? MINOR : CARD}
            ${b.id === nextId ? 'ring-2 ring-stone-800/70 dark:ring-stone-200/70' : ''}`}>
            {!minor && (
              <span className="absolute inset-y-2 left-0 w-1 rounded-full"
                style={{ background: colorOf(b, ctx.categories) }} />
            )}
            <div className="flex items-center gap-3 pl-1">
              {actionable && (
                <input type="checkbox" className="h-4 w-4 accent-stone-800" checked={done}
                  aria-label={`Marcar ${labelOf(b, ctx)} como hecho`}
                  onChange={() => onToggle(b)} />
              )}
              <div className={`flex-1 ${done ? 'line-through opacity-50' : ''}`}>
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
