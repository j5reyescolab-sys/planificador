import { useEffect, useMemo, useRef, useState } from 'react';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import { useProfile } from '../../state/useProfile';
import { usePlan } from '../../state/usePlan';
import { addDaysISO, fromISO, toISO } from '../../domain/time';
import { labelOf } from '../../domain/blockLabel';
import type { PlanBlock } from '../../domain/types';
import { monthGrid, todayISO, visibleHours, weekDates } from '../../domain/calendar';
import { Segmented } from '../components/ui';
import { TimeGrid } from './calendar/TimeGrid';
import { TaskChip, TaskInbox } from './calendar/TaskInbox';
import { useCalendarDrag } from './calendar/useCalendarDrag';
import { DayHeaders } from './calendar/DayHeaders';
import { WeekGoals } from './calendar/WeekGoals';
import { MonthView } from './calendar/MonthView';
import { PendingProposal } from '../components/PendingProposal';
import { useProposals } from '../../state/useProposals';
import { BlockSheet } from './calendar/BlockSheet';

type View = 'day' | 'week' | 'month';

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function title(view: View, anchor: string): string {
  const d = fromISO(anchor);
  if (view === 'month') {
    return cap(d.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }));
  }
  if (view === 'day') {
    return cap(d.toLocaleDateString('es-ES',
      { weekday: 'long', day: 'numeric', month: 'long' }));
  }
  const w = weekDates(anchor);
  const f = (iso: string) =>
    fromISO(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return `${f(w[0])} – ${f(w[6])}`;
}

export function CalendarScreen() {
  const { profile, fixed, goals, categories } = useProfile();
  const { blocks, tasks, events, loadRange, moveBlock, addBlock, removeBlock, setStatus } =
    usePlan();
  const [view, setView] = useState<View>('week');
  const [anchor, setAnchor] = useState(todayISO());
  const [picked, setPicked] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const bodyRef = useRef<HTMLDivElement>(null);
  const propose = useProposals((s) => s.propose);
  const hourPx = view === 'day' ? 56 : 38;

  const dates = useMemo(() => view === 'day' ? [anchor] : view === 'week' ? weekDates(anchor)
    : monthGrid(anchor), [view, anchor]);
  useEffect(() => { void loadRange(dates[0], dates[dates.length - 1]); }, [dates, loadRange]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(t);
  }, [toast]);
  const drag = useCalendarDrag({
    dates, hourPx, fromHour: profile ? visibleHours(profile).from : 0, blocks, tasks,
    profile: profile!, bodyRef, notify: setToast, moveBlock, addBlock,
  });
  if (!profile) return null;

  const ctx = { goals, tasks, fixed, events, categories };
  const ctxLabel = (b: PlanBlock) => labelOf(b, ctx);
  const selected = blocks.find((b) => b.id === picked);
  const step = (dir: number) => {
    const d = fromISO(anchor);
    if (view === 'month') setAnchor(toISO(new Date(d.getFullYear(), d.getMonth() + dir, 1)));
    else setAnchor(addDaysISO(anchor, dir * (view === 'week' ? 7 : 1)));
  };
  const open = (d: string) => { setAnchor(d); setView('day'); };
  const nav = 'rounded-lg px-2.5 py-1 text-sm hover:bg-stone-100 dark:hover:bg-stone-800';

  return (
    <div>
      <PendingProposal />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h1 className="flex-1 text-xl font-semibold">{title(view, anchor)}</h1>
        <button type="button" className={nav} aria-label="Anterior"
          onClick={() => step(-1)}>‹</button>
        <button type="button" className={nav} onClick={() => setAnchor(todayISO())}>Hoy</button>
        <button type="button" className={nav} aria-label="Siguiente"
          onClick={() => step(1)}>›</button>
      </div>
      <div className="mb-4">
        <Segmented value={view} onChange={setView}
          options={[['day', 'Día'], ['week', 'Semana'], ['month', 'Mes']]} />
      </div>
      {view === 'month' ? (
        <MonthView anchor={anchor} blocks={blocks} tasks={tasks} events={events}
          categories={categories} onPick={open} />
      ) : (
        <>
          <DndContext sensors={drag.sensors} onDragStart={drag.onDragStart}
            onDragEnd={drag.onDragEnd}>
            <TaskInbox tasks={tasks} categories={categories}
              scheduled={new Set(blocks.filter((b) => b.source === 'task').map((b) => b.refId))} />
            <DayHeaders dates={dates} blocks={blocks} profile={profile} fixed={fixed}
              onPick={open} />
            <TimeGrid dates={dates} blocks={blocks} ctx={ctx} hours={visibleHours(profile)}
              hourPx={hourPx} compact={view === 'week'} bodyRef={bodyRef}
              onSelect={(b) => setPicked(b.id)} />
            <DragOverlay>
              {drag.activeTask && <TaskChip task={drag.activeTask} categories={categories} />}
            </DragOverlay>
          </DndContext>
        </>
      )}
      {view === 'week' && <WeekGoals blocks={blocks} goals={goals} categories={categories} />}
      {selected && (
        <BlockSheet b={selected} ctx={ctx} onClose={() => setPicked(null)}
          onStatus={(s) => void setStatus(selected.id, s)}
          onRemove={() => { void removeBlock(selected.id); setPicked(null); }}
          onCancelEvent={() => {
            setPicked(null);
            void propose({ reason: `Cancelar «${ctxLabel(selected)}»`, origin: 'user',
              removeEventIds: [selected.refId ?? ''] });
          }} />
      )}
      {toast && (
        <div role="status" className="fixed inset-x-0 bottom-44 z-30 mx-auto w-fit rounded-full
          bg-stone-800 px-4 py-2 text-sm text-white shadow-lg">{toast}</div>
      )}
    </div>
  );
}
