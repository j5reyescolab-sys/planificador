import { create } from 'zustand';
import { db } from '../data/db';
import { blockRepo, eventRepo, taskRepo } from '../data/repos';
import { generateWeekPlan, type PlanResult } from '../domain/engine';
import { addDaysISO, toISO, weekStartISO } from '../domain/time';
import type { CalendarEvent, PlanBlock, Task } from '../domain/types';
import { useProfile } from './useProfile';

interface PlanState {
  weekStart: string;
  blocks: PlanBlock[];
  tasks: Task[];
  events: CalendarEvent[];
  /** Resultado de la última generación (avisos, propuestas de ajuste, pendientes). */
  last: PlanResult | null;
  load: () => Promise<void>;
  /** Replanifica desde ahora. Conserva lo hecho, saltado o bloqueado. Devuelve el resultado. */
  generate: () => Promise<PlanResult>;
  setStatus: (id: string, status: PlanBlock['status']) => Promise<void>;
}

const nowInfo = () => {
  const d = new Date();
  return { date: toISO(d), minute: d.getHours() * 60 + d.getMinutes() };
};

const isKept = (b: PlanBlock) =>
  (b.source === 'goal' || b.source === 'task') && (b.locked || b.status !== 'planned');

export const usePlan = create<PlanState>((set, get) => ({
  weekStart: weekStartISO(new Date()),
  blocks: [],
  tasks: [],
  events: [],
  last: null,
  async load() {
    const weekStart = weekStartISO(new Date());
    const [blocks, tasks, events] = await Promise.all([
      db.planBlocks.where('date').between(weekStart, addDaysISO(weekStart, 6), true, true)
        .toArray(),
      taskRepo.all(), eventRepo.all(),
    ]);
    set({ weekStart, blocks, tasks, events });
  },
  async generate() {
    await get().load();
    const { profile, fixed, goals, categories } = useProfile.getState();
    const { weekStart, blocks, tasks, events } = get();
    const now = nowInfo();
    const keep = blocks.filter(isKept);
    const result = generateWeekPlan({
      profile: profile!, fixed, goals, tasks, events, categories, weekStart, now, keep,
    });
    if (result.status === 'ok') {
      // Reemplaza lo planificado desde hoy, salvo lo conservado.
      const drop = blocks.filter((b) => b.date >= now.date && !isKept(b)).map((b) => b.id);
      await db.transaction('rw', db.planBlocks, async () => {
        await db.planBlocks.bulkDelete(drop);
        await blockRepo.putMany(result.blocks);
      });
    }
    await get().load();
    set({ last: result });
    return result;
  },
  async setStatus(id, status) {
    const b = get().blocks.find((x) => x.id === id);
    if (!b) return;
    await blockRepo.put({ ...b, status, locked: status !== 'planned' });
    await get().load();
  },
}));
