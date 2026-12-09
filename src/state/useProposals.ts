import { create } from 'zustand';
import { db } from '../data/db';
import { blockRepo, eventRepo, limitRepo, proposalRepo, taskRepo } from '../data/repos';
import type { Proposal } from '../domain/proposal';
import { buildProposal, hashBlocks, type ReplanSpec } from '../domain/replan';
import { toISO } from '../domain/time';
import type { CalendarEvent, PlanBlock } from '../domain/types';
import { usePlan } from './usePlan';
import { useProfile } from './useProfile';

export interface Notice { tone: 'info' | 'warn'; text: string; suggestions: string[] }
interface Undo {
  restoreBlocks: PlanBlock[]; deleteBlockIds: string[];
  restoreEvents: CalendarEvent[]; deleteEventIds: string[]; deleteLimitIds: string[];
}

interface State {
  pending: Proposal | null;
  notice: Notice | null;
  applied: Undo | null;
  load: () => Promise<void>;
  /** Calcula una propuesta de reorganización (no cambia nada hasta aceptarla). */
  propose: (spec: ReplanSpec) => Promise<void>;
  accept: () => Promise<void>;
  reject: () => Promise<void>;
  undo: () => Promise<void>;
  dismiss: () => void;
}

const reload = () => {
  const { range, loadRange } = usePlan.getState();
  return range.from ? loadRange(range.from, range.to) : usePlan.getState().load();
};

export const useProposals = create<State>((set, get) => ({
  pending: null, notice: null, applied: null,
  async load() {
    const all = await db.proposals.where('status').equals('pending').toArray();
    const latest = all.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
    set({ pending: latest });
  },
  async propose(spec) {
    await usePlan.getState().load();
    const { profile, fixed, goals, categories } = useProfile.getState();
    const [tasks, events, limits] = await Promise.all([taskRepo.all(), eventRepo.all(),
      limitRepo.all()]);
    const { weekStart, blocks } = usePlan.getState();
    const d = new Date();
    const now = { date: toISO(d), minute: d.getHours() * 60 + d.getMinutes() };
    const out = buildProposal(
      { profile: profile!, fixed, goals, tasks, events, limits, categories, weekStart, now },
      blocks, spec, { goals, tasks, fixed, events: [...events, ...(spec.addEvents ?? [])],
        categories });
    if (!out.ok) {
      return set({ pending: null, notice: { tone: 'warn', suggestions: out.result.suggestions,
        text: 'Con este cambio tu semana ya no cabe. No toco nada; te propongo ajustar:' } });
    }
    const p = out.proposal;
    if (!p.changes.length && !p.addEvents.length && !p.removeEventIds.length
      && !p.addLimits.length) {
      return set({ pending: null, notice: { tone: 'info', suggestions: [],
        text: 'Tu plan ya está bien: no hace falta mover nada.' } });
    }
    await db.proposals.where('status').equals('pending').modify({ status: 'stale' });
    await proposalRepo.put(p);
    set({ pending: p, notice: null, applied: null });
  },
  async accept() {
    const p = get().pending;
    if (!p) return;
    const now = await db.planBlocks.bulkGet(p.removed.map((b) => b.id));
    if (hashBlocks(now.filter((b): b is PlanBlock => !!b)) !== p.baseHash) {
      await proposalRepo.put({ ...p, status: 'stale' });
      return set({ pending: null, notice: { tone: 'warn', suggestions: [],
        text: 'El plan ha cambiado desde que preparé esta propuesta. Vuelve a pedirla.' } });
    }
    const goneEvents = (await db.events.bulkGet(p.removeEventIds))
      .filter((e): e is CalendarEvent => !!e);
    await db.transaction('rw', db.planBlocks, db.events, db.proposals, db.limits, async () => {
      await db.planBlocks.bulkDelete(p.removed.map((b) => b.id));
      await blockRepo.putMany(p.blocks);
      await db.events.bulkDelete(p.removeEventIds);
      await eventRepo.putMany(p.addEvents);
      await limitRepo.putMany(p.addLimits);
      await proposalRepo.put({ ...p, status: 'accepted' });
    });
    await reload();
    set({ pending: null, notice: null, applied: {
      restoreBlocks: p.removed, deleteBlockIds: p.blocks.map((b) => b.id),
      restoreEvents: goneEvents, deleteEventIds: p.addEvents.map((e) => e.id),
      deleteLimitIds: p.addLimits.map((l) => l.id) } });
  },
  async reject() {
    const p = get().pending;
    if (p) await proposalRepo.put({ ...p, status: 'rejected' });
    set({ pending: null });
  },
  async undo() {
    const u = get().applied;
    if (!u) return;
    await db.transaction('rw', db.planBlocks, db.events, db.limits, async () => {
      await db.limits.bulkDelete(u.deleteLimitIds);
      await db.planBlocks.bulkDelete(u.deleteBlockIds);
      await blockRepo.putMany(u.restoreBlocks);
      await db.events.bulkDelete(u.deleteEventIds);
      await eventRepo.putMany(u.restoreEvents);
    });
    await reload();
    set({ applied: null });
  },
  dismiss: () => set({ notice: null, applied: null }),
}));
