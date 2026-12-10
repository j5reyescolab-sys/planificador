import { create } from 'zustand';
import { db } from '../data/db';
import { limitRepo, blockRepo, eventRepo, taskRepo } from '../data/repos';
import { canPlace, movedBlock } from '../domain/calendar';
import { isKept } from '../domain/replan';
import type { PlanResult } from '../domain/engine';
import { planWithRelief } from '../domain/relax';
import { addDaysISO, toHHMM, toISO, toMin, weekStartISO } from '../domain/time';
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
  /** Cambia día, hora y duración de un bloque. Devuelve el motivo si no cabe, o null. */
  editBlock: (id: string, to: { date: string; start: string; durationMin: number })
    => Promise<string | null>;
  removeBlock: (id: string) => Promise<void>;
  /** Replanifica desde ahora. Conserva lo hecho, saltado o bloqueado. Devuelve el resultado. */
  generate: () => Promise<PlanResult>;
  setStatus: (id: string, status: PlanBlock['status']) => Promise<void>;
}

const nowInfo = () => {
  const d = new Date();
  return { date: toISO(d), minute: d.getHours() * 60 + d.getMinutes() };
};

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
  async editBlock(id, to) {
    const b = await blockRepo.get(id);
    const profile = useProfile.getState().profile;
    if (!b || !profile) return 'No encuentro ese bloque.';
    const start = toMin(to.start);
    const edited = { ...b, date: to.date, start: to.start, end: toHHMM(start + to.durationMin) };
    const day = await db.planBlocks.where('date').equals(to.date).toArray();
    const check = canPlace(day, edited, to.date, start, profile);
    if (!check.ok) return check.reason;
    await blockRepo.put({ ...edited, locked: true });
    await get().loadRange(get().range.from, get().range.to);
    return null;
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
    const keep = blocks.filter((b) => isKept(b, now));
    const limits = await limitRepo.all();
    const { result, notes } = planWithRelief({
      profile: profile!, fixed, goals, tasks, events, limits, categories, weekStart, now, keep,
    }, categories);
    result.warnings = [...notes, ...result.warnings];
    if (result.status === 'ok') {
      // Reemplaza lo planificado desde hoy, salvo lo conservado.
      const drop = blocks.filter((b) => b.date >= now.date && !isKept(b, now)).map((b) => b.id);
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
    const b = await blockRepo.get(id);
    if (!b) return;
    await blockRepo.put({ ...b, status, locked: status !== 'planned' });
    await get().loadRange(get().range.from, get().range.to);
  },
}));
