import { db } from '../data/db';
import { eventRepo, limitRepo, taskRepo } from '../data/repos';
import { newId } from '../domain/ids';
import { addDaysISO, fromISO, toISO, weekStartISO } from '../domain/time';
import type { Category, CategoryKind } from '../domain/types';
import type { ReplanSpec } from '../domain/replan';
import { useProfile } from '../state/useProfile';
import { useProposals } from '../state/useProposals';
import { useTasks } from '../state/useTasks';
import type { Effect } from './types';
import type { World } from './world';

/** Datos actuales (perfil, tareas, eventos, bloques de esta semana y la siguiente). */
export async function loadWorld(): Promise<World> {
  const d = new Date();
  const today = toISO(d);
  const weekStart = weekStartISO(fromISO(today));
  const { profile, categories, fixed, goals } = useProfile.getState();
  const [tasks, events, limits, blocks] = await Promise.all([taskRepo.all(), eventRepo.all(),
    limitRepo.all(), db.planBlocks.where('date').between(weekStart, addDaysISO(weekStart, 13),
      true, true).toArray()]);
  return { today, nowMin: d.getHours() * 60 + d.getMinutes(), profile: profile!, categories,
    fixed, goals, tasks, events, limits, blocks, weekStart };
}

const catOf = (cats: Category[], kind: CategoryKind) =>
  (cats.find((c) => c.kind === kind && !c.archived) ?? cats[0]).id;

const replan = (reason: string, extra: Omit<ReplanSpec, 'reason' | 'origin'> = {}) =>
  useProposals.getState().propose({ reason, origin: 'assistant', ...extra });

/** Ejecuta la acción con los mismos almacenes que la interfaz. Devuelve los ids de tareas creadas. */
export async function execute(e: Effect): Promise<string[]> {
  const { categories, goals, saveGoal } = useProfile.getState();
  await useTasks.getState().load();
  const tasks = useTasks.getState();
  switch (e.type) {
    case 'createTasks': {
      const ids: string[] = [];
      for (const d of e.drafts) {
        const t = await tasks.add({ title: d.title, categoryId: catOf(categories, d.kind),
          durationMin: d.durationMin, deadline: d.deadline, notBefore: d.notBefore,
          priority: d.priority, recurrence: d.recurrence, splittable: true });
        ids.push(t.id);
      }
      await replan('Tareas dictadas', { addLimits: e.limits.map((l) => ({ ...l, id: newId('lim') })) });
      return ids;
    }
    case 'createEvent': {
      const ev = { id: newId('ev'), title: e.event.title, categoryId: catOf(categories, e.event.kind),
        date: e.event.date, start: e.event.start, end: e.event.end };
      await replan(`Evento: ${ev.title}`, { addEvents: [ev] });
      return [];
    }
    case 'createEvents': {
      const mk = (x: (typeof e.events)[number]) => ({ id: newId('ev'), title: x.title,
        categoryId: catOf(categories, x.kind), date: x.date, start: x.start, end: x.end });
      const monday = weekStartISO(new Date());
      const inWeek = e.events.filter((x) => x.date >= monday && x.date < addDaysISO(monday, 7));
      const later = e.events.filter((x) => !inWeek.includes(x));
      if (later.length) await eventRepo.putMany(later.map(mk));
      if (inWeek.length) await replan('Mi semana', { addEvents: inWeek.map(mk) });
      return [];
    }
    case 'createGoal':
      await saveGoal({ id: newId('goal'), title: e.title, categoryId: catOf(categories, e.kind),
        minutesPerSession: e.minutes, sessionsPerWeek: e.perWeek, preferredWindow: 'any',
        essential: false, protected: e.protected, active: true });
      await replan(`Nuevo objetivo: ${e.title}`);
      return [];
    case 'goalTime': {
      const g = goals.find((x) => x.id === e.goalId);
      if (g) await saveGoal({ ...g, sessionsPerWeek: e.perWeek });
      if (e.protectOthers) {
        for (const o of goals.filter((x) => x.id !== e.goalId && x.active)) {
          const k = categories.find((c) => c.id === o.categoryId)?.kind;
          if (k === 'sport' && !o.protected) await saveGoal({ ...o, protected: true });
        }
      }
      await replan('Más tiempo para un objetivo');
      return [];
    }
    case 'rescheduleTask': case 'extendTask': {
      for (const id of e.taskIds) {
        const t = tasks.tasks.find((x) => x.id === id);
        if (!t) continue;
        await tasks.update(e.type === 'rescheduleTask'
          ? { ...t, notBefore: e.notBefore, deadline: t.deadline && t.deadline < e.notBefore
            ? e.notBefore : t.deadline }
          : { ...t, durationMin: Math.min(1440, t.durationMin + e.extraMin) });
      }
      await replan(e.type === 'rescheduleTask' ? 'Tarea movida' : 'Tarea ampliada');
      return e.taskIds;
    }
    case 'completeTask':
      for (const id of e.taskIds) await tasks.setStatus(id, 'done');
      return e.taskIds;
    case 'completeGoalToday': {
      const today = toISO(new Date());
      const b = (await db.planBlocks.where('date').equals(today).toArray())
        .find((x) => x.source === 'goal' && x.refId === e.goalId && x.status === 'planned');
      if (b) await db.planBlocks.put({ ...b, status: 'done', locked: true });
      return [];
    }
    case 'deleteTask':
      for (const id of e.taskIds) await tasks.remove(id);
      return [];
    case 'reorganize':
      await replan(e.lostMin ? `He perdido ${e.lostMin / 60} h` : 'Reorganizar desde ahora');
      return [];
  }
}
