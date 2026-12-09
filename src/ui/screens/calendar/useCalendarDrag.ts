import { useRef, useState, type RefObject } from 'react';
import {
  MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { canPlace } from '../../../domain/calendar';
import { newId } from '../../../domain/ids';
import { toHHMM, toMin } from '../../../domain/time';
import type { PlanBlock, Task, UserProfile } from '../../../domain/types';

interface Opts {
  dates: string[]; hourPx: number; fromHour: number; blocks: PlanBlock[]; tasks: Task[];
  profile: UserProfile; bodyRef: RefObject<HTMLDivElement | null>;
  notify: (msg: string) => void;
  moveBlock: (id: string, date: string, start: number) => Promise<void>;
  addBlock: (b: PlanBlock) => Promise<void>;
}

function pointerOf(ev: Event): { x: number; y: number } {
  const t = ev as unknown as { clientX?: number; clientY?: number;
    touches?: ArrayLike<{ clientX: number; clientY: number }> };
  const p = t.touches?.[0] ?? t;
  return { x: p.clientX ?? 0, y: p.clientY ?? 0 };
}

/** Arrastre en el calendario: mover bloques y soltar tareas de la bandeja en una hora. */
export function useCalendarDrag(o: Opts) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const o_ = useRef(o);
  o_.current = o;
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  const onDragStart = (e: DragStartEvent) => {
    const id = String(e.active.id);
    if (id.startsWith('task:')) {
      setActiveTask(o.tasks.find((t) => t.id === id.slice(5)) ?? null);
    }
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveTask(null);
    const { dates, hourPx, fromHour, blocks, tasks, profile, bodyRef, notify } = o_.current;
    const body = bodyRef.current;
    if (!body) return;
    const rect = body.getBoundingClientRect();
    const colW = rect.width / dates.length;
    const pxMin = hourPx / 60;
    const id = String(e.active.id);

    if (id.startsWith('task:')) {
      const task = tasks.find((t) => t.id === id.slice(5));
      const p = pointerOf(e.activatorEvent);
      const x = p.x + e.delta.x;
      const y = p.y + e.delta.y;
      if (!task || x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return;
      const date = dates[Math.min(dates.length - 1, Math.floor((x - rect.left) / colW))];
      const start = Math.round((fromHour * 60 + (y - rect.top) / pxMin) / 15) * 15;
      const end = start + task.durationMin;
      const block: PlanBlock = {
        id: newId('blk'), date, start: toHHMM(start), end: toHHMM(end), source: 'task',
        refId: task.id, categoryId: task.categoryId, locked: true, status: 'planned',
      };
      const check = canPlace(blocks, block, date, start, profile);
      if (!check.ok) return notify(check.reason);
      void o_.current.addBlock(block);
      return;
    }

    const b = blocks.find((x) => x.id === id);
    if (!b) return;
    const idx = Math.max(0, Math.min(dates.length - 1,
      dates.indexOf(b.date) + Math.round(e.delta.x / colW)));
    const start = Math.round((toMin(b.start) + e.delta.y / pxMin) / 15) * 15;
    const check = canPlace(blocks, b, dates[idx], start, profile);
    if (!check.ok) return notify(check.reason);
    if (dates[idx] !== b.date || start !== toMin(b.start)) {
      void o_.current.moveBlock(b.id, dates[idx], start);
    }
  };

  return { sensors, onDragStart, onDragEnd, activeTask };
}
