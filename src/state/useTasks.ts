import { create } from 'zustand';
import { db } from '../data/db';
import { taskRepo } from '../data/repos';
import { newId } from '../domain/ids';
import { spawnNext } from '../domain/recurrence';
import { toISO } from '../domain/time';
import type { Task } from '../domain/types';

export type TaskDraft = Omit<Task, 'id' | 'status' | 'createdAt' | 'doneAt'>;

interface TasksState {
  tasks: Task[];
  load: () => Promise<void>;
  add: (d: TaskDraft) => Promise<Task>;
  update: (t: Task) => Promise<void>;
  remove: (id: string) => Promise<void>;
  setStatus: (id: string, status: Task['status']) => Promise<void>;
}

/** Al completar una tarea: sus bloques pasados cuentan como hechos y los futuros se liberan. */
async function settleBlocks(taskId: string, today: string) {
  const mine = await db.planBlocks.where('refId').equals(taskId).toArray();
  const planned = mine.filter((b) => b.source === 'task' && b.status === 'planned');
  await db.planBlocks.bulkDelete(planned.filter((b) => b.date > today).map((b) => b.id));
  await db.planBlocks.bulkPut(planned.filter((b) => b.date <= today)
    .map((b) => ({ ...b, status: 'done' as const, locked: true })));
}

export const useTasks = create<TasksState>((set, get) => ({
  tasks: [],
  async load() {
    set({ tasks: await taskRepo.all() });
  },
  async add(d) {
    const t = await taskRepo.put({
      ...d, id: newId('task'), status: 'pending', createdAt: new Date().toISOString(),
    });
    await get().load();
    return t;
  },
  async update(t) {
    await taskRepo.put(t);
    await get().load();
  },
  async remove(id) {
    await db.transaction('rw', db.tasks, db.planBlocks, async () => {
      await taskRepo.remove(id);
      await db.planBlocks.where('refId').equals(id).delete();
    });
    await get().load();
  },
  async setStatus(id, status) {
    const t = get().tasks.find((x) => x.id === id);
    if (!t) return;
    const today = toISO(new Date());
    const done = status === 'done';
    await taskRepo.put({ ...t, status, doneAt: done ? new Date().toISOString() : undefined });
    if (done) {
      await settleBlocks(id, today);
      const next = spawnNext(t, today);
      if (next) await taskRepo.put(next);
    }
    await get().load();
  },
}));
