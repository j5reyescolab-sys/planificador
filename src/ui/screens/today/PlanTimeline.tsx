import { useState } from 'react';
import { blockSpan, formatHours, toHHMM, toMin } from '../../../domain/time';
import { colorOf, labelOf, type LabelCtx } from '../../../domain/blockLabel';
import type { PlanBlock } from '../../../domain/types';
import { BlockEditor } from '../../components/BlockEditor';
import { MealTimeEditor } from '../../components/MealTimeEditor';
import { MarkButtons } from './MarkButtons';

const CARD = 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900/60';
const QUIET = ['break', 'commute', 'meal', 'sleep'];

interface Row { key: string; block?: PlanBlock; freeMin?: number; start: string; end: string }

/** Intercala los huecos sin planificar (≥ 30 min) entre los bloques del día. */
function rowsOf(blocks: PlanBlock[], wake: string, sleep: string): Row[] {
  const sorted = [...blocks].sort((a, b) => toMin(a.start) - toMin(b.start));
  const rows: Row[] = [];
  let cursor = toMin(wake);
  const dayEnd = toMin(sleep) <= toMin(wake) ? 1440 : toMin(sleep);
  const gap = (from: number, to: number) => {
    if (to - from >= 30) {
      rows.push({ key: `f${from}`, freeMin: to - from, start: toHHMM(from), end: toHHMM(to) });
    }
  };
  for (const b of sorted) {
    gap(cursor, toMin(b.start));
    rows.push({ key: b.id, block: b, start: b.start, end: b.end });
    cursor = Math.max(cursor, toMin(b.start) + blockSpan(b));
  }
  gap(cursor, dayEnd);
  return rows;
}

/** Tu día en orden. Lo importante en tarjeta; comidas, trayectos y descansos, discretos. */
export function PlanTimeline({ blocks, ctx, wake, sleep, nextId, onMark }: {
  blocks: PlanBlock[]; ctx: LabelCtx; wake: string; sleep: string; nextId?: string;
  onMark: (b: PlanBlock, status: PlanBlock['status']) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <ol className="space-y-1.5">
      {rowsOf(blocks, wake, sleep).map((r) => {
        const time = <span className="w-11 shrink-0 pt-2 font-mono text-xs text-stone-400">
          {r.start}</span>;
        if (!r.block) {
          return (
            <li key={r.key} className="flex gap-2">
              {time}
              <div className="flex-1 rounded-lg border border-dashed border-stone-200 px-3 py-1
                text-xs text-stone-400 dark:border-stone-800">
                Libre · {formatHours(r.freeMin!)}
              </div>
            </li>
          );
        }
        const b = r.block;
        const label = labelOf(b, ctx);
        const actionable = b.source === 'goal' || b.source === 'task';
        const off = b.status === 'done' || b.status === 'skipped';
        if (QUIET.includes(b.source)) {
          const meal = b.source === 'meal';
          return (
            <li key={r.key} className="flex gap-2">
              {time}
              <div className="flex-1 px-1 py-1 text-sm text-stone-500">
                <div className="flex items-center gap-2">
                  <span>{meal ? '🍽️ ' : ''}{label}</span>
                  <span className="text-xs text-stone-400">{r.start}–{r.end}</span>
                  {meal && (
                    <button type="button" aria-label={`Cambiar hora de ${label}`}
                      className="ml-auto text-xs text-stone-400 underline"
                      onClick={() => setEditing(editing === b.id ? null : b.id)}>
                      Cambiar hora
                    </button>
                  )}
                </div>
                {editing === b.id && (
                  <div className="mt-2"><MealTimeEditor date={b.date} meal={label}
                    start={b.start} onDone={() => setEditing(null)} /></div>
                )}
              </div>
            </li>
          );
        }
        return (
          <li key={r.key} className="flex gap-2">
            {time}
            <div className={`relative flex-1 rounded-xl border px-3 py-2 ${CARD}
              ${b.id === nextId ? 'ring-2 ring-stone-800/70 dark:ring-stone-200/70' : ''}`}>
              <span className="absolute inset-y-2 left-0 w-1 rounded-full"
                style={{ background: colorOf(b, ctx.categories) }} />
              <div className="flex items-center gap-3 pl-1">
                {actionable && <MarkButtons b={b} label={label} onMark={onMark} />}
                <div className={`flex-1 ${off ? 'line-through opacity-50' : ''}`}>
                  <div className="text-sm font-medium">{label}</div>
                  <div className="text-xs text-stone-500">
                    {r.start}–{r.end} · {formatHours(blockSpan(b))}
                  </div>
                </div>
                {b.id === nextId && (
                  <span className="text-[10px] uppercase text-stone-500">Siguiente</span>
                )}
                {actionable && (
                  <button type="button" aria-label={`Editar ${label}`}
                    className="text-xs text-stone-400 underline"
                    onClick={() => setEditing(editing === b.id ? null : b.id)}>Editar</button>
                )}
              </div>
              {editing === b.id && actionable && (
                <BlockEditor b={b} onDone={() => setEditing(null)} />
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
