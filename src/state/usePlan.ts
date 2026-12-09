import { create } from 'zustand';
import { db } from '../data/db';
import { blockRepo, eventRepo, taskRepo } from '../data/repos';
import { movedBlock } from '../domain/calendar';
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
  /** Rango de fechas cargado en `blocks`. */
  range: { from: string; to: string };
  load: () => Promise<void>;
  loadRange: (from: string, to: string) => Promise<void>;
  moveBlock: (id: string, date: string, start: number) => Promise<void>;
  addBlock: (b: PlanBlock) => Promise<void>;
  removeBlock: (id: string) => Promise<void>;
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
  range: { from: '', to: '' },
  async load() {
    const weekStart = weekStartISO(new Date());
    set({ weekStart });
    await get().loadRange(weekStart, addDaysISO(weekStart, 6));
  },
  async loadRange(from, to) {
    const [blocks, tasks, events] = await Promise.all([
      db.planBlocks.where('date').between(from, to, true, true).toArray(),
      taskRepo.all(), eventRepo.all(),
    ]);
    set({ blocks, tasks, events, range: { from, to } });
  },
  async moveBlock(id, date, start) {
    const b = (await blockRepo.get(id));
    if (!b) return;
    await blockRepo.put(movedBlock(b, date, start));
    await get().loadRange(get().range.from, get().range.to);
  },
  async addBlock(b) {
    await blockRepo.put(b);
    await get().loadRange(get().range.from, get().range.to);
  },
  async removeBlock(id) {
    await blockRepo.remove(id);
    await get().loadRange(get().range.from, get().range.to);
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
    await get().loadRange(get().range.from, get().range.to);
  },
}));
