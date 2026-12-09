import { useRef } from 'react';
import {
  DndContext, MouseSensor, TouchSensor, useDraggable, useSensor, useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { blockSpan, toMin } from '../../../domain/time';
import { colorOf, labelOf, type LabelCtx } from '../../../domain/blockLabel';
import { isMovable, todayISO } from '../../../domain/calendar';
import type { PlanBlock } from '../../../domain/types';

const GUTTER = 40;

function BlockCard({ b, ctx, top, height, compact, onSelect }: {
  b: PlanBlock; ctx: LabelCtx; top: number; height: number; compact: boolean;
  onSelect: (b: PlanBlock) => void;
}) {
  const movable = isMovable(b);
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: b.id, disabled: !movable });
  const faint = b.source === 'break' || b.source === 'commute';
  const color = colorOf(b, ctx.categories);
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} onClick={() => onSelect(b)}
      role="button" aria-label={labelOf(b, ctx)}
      className={`absolute inset-x-0.5 overflow-hidden rounded-md px-1 text-left leading-tight
        ${faint ? 'z-0 opacity-50' : 'z-10 shadow-sm'} ${movable ? 'cursor-grab touch-none' : ''}
        ${isDragging ? 'z-30 opacity-80 shadow-lg' : ''}
        ${b.status === 'done' || b.status === 'skipped' ? 'opacity-50' : ''}`}
      style={{
        top, height, background: `${color}${faint ? '55' : '40'}`,
        borderLeft: `3px solid ${color}`,
        transform: transform ? `translate3d(${transform.x}px,${transform.y}px,0)` : undefined,
      }}>
      <div className={`truncate ${compact ? 'text-[10px]' : 'text-xs'} font-medium
        ${b.status === 'done' ? 'line-through' : ''}`}>
        {b.status === 'done' && '✓ '}{b.locked && b.source !== 'fixed' && !compact && '📌 '}
        {labelOf(b, ctx)}
      </div>
      {!compact && height > 34 && (
        <div className="text-[10px] text-stone-500">{b.start}–{b.end}</div>
      )}
    </div>
  );
}

/** Cuadrícula horaria compartida por la vista diaria y la semanal. */
export function TimeGrid({ dates, blocks, ctx, hours, hourPx, compact, onSelect, onMove }: {
  dates: string[]; blocks: PlanBlock[]; ctx: LabelCtx; hours: { from: number; to: number };
  hourPx: number; compact: boolean; onSelect: (b: PlanBlock) => void;
  /** Devuelve false si el movimiento no es válido (el bloque vuelve a su sitio). */
  onMove: (b: PlanBlock, date: string, start: number) => boolean;
}) {
  const body = useRef<HTMLDivElement>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );
  const pxMin = hourPx / 60;
  const px = (min: number) => (min - hours.from * 60) * pxMin;
  const today = todayISO();
  const now = new Date().getHours() * 60 + new Date().getMinutes();

  const onDragEnd = (e: DragEndEvent) => {
    const b = blocks.find((x) => x.id === e.active.id);
    if (!b || !body.current) return;
    const colW = body.current.clientWidth / dates.length;
    const idx = Math.max(0, Math.min(dates.length - 1,
      dates.indexOf(b.date) + Math.round(e.delta.x / colW)));
    const start = Math.round((toMin(b.start) + e.delta.y / pxMin) / 15) * 15;
    onMove(b, dates[idx], start);
  };

  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}>
      <div className="flex" style={{ height: (hours.to - hours.from) * hourPx }}>
        <div className="relative shrink-0" style={{ width: GUTTER }}>
          {Array.from({ length: hours.to - hours.from }, (_, i) => (
            <span key={i} className="absolute right-1.5 -translate-y-1/2 text-[10px]
              text-stone-400" style={{ top: i * hourPx }}>{hours.from + i}:00</span>
          ))}
        </div>
        <div ref={body} className="relative grid flex-1 border-l border-stone-200
          dark:border-stone-800" style={{ gridTemplateColumns: `repeat(${dates.length}, 1fr)` }}>
          {Array.from({ length: hours.to - hours.from }, (_, i) => (
            <div key={i} className="pointer-events-none absolute inset-x-0 border-t
              border-stone-200/70 dark:border-stone-800/70" style={{ top: i * hourPx }} />
          ))}
          {dates.map((d) => (
            <div key={d} className="relative border-r border-stone-100 last:border-r-0
              dark:border-stone-900">
              {blocks.filter((b) => b.date === d && b.source !== 'sleep').map((b) => (
                <BlockCard key={b.id} b={b} ctx={ctx} compact={compact} onSelect={onSelect}
                  top={px(toMin(b.start))} height={Math.max(16, blockSpan(b) * pxMin - 1)} />
              ))}
              {d === today && now >= hours.from * 60 && (
                <div className="pointer-events-none absolute inset-x-0 z-20 h-0.5 bg-red-500"
                  style={{ top: px(now) }} />
              )}
            </div>
          ))}
        </div>
      </div>
    </DndContext>
  );
}
