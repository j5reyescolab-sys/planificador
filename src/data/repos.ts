import {
  CalendarEvent, Category, DayLimit, FixedSchedule, Goal, PlanBlock, Task, UserProfile,
} from '../domain/types';
import { Proposal } from '../domain/proposal';
import { defaultCategories, defaultProfile } from '../domain/defaults';
import { db } from './db';
import { makeRepo } from './repo';

export const profileRepo = makeRepo(() => db.profile, UserProfile);
export const categoryRepo = makeRepo(() => db.categories, Category);
export const fixedRepo = makeRepo(() => db.fixedSchedules, FixedSchedule);
export const goalRepo = makeRepo(() => db.goals, Goal);
export const taskRepo = makeRepo(() => db.tasks, Task);
export const eventRepo = makeRepo(() => db.events, CalendarEvent);
export const blockRepo = makeRepo(() => db.planBlocks, PlanBlock);
export const limitRepo = makeRepo(() => db.limits, DayLimit);
export const proposalRepo = makeRepo(() => db.proposals, Proposal);

/** Crea perfil y categorías por defecto la primera vez. Idempotente. */
export async function ensureSeed(): Promise<void> {
  await db.transaction('rw', db.profile, db.categories, async () => {
    if (!(await db.profile.get('me'))) await profileRepo.put(defaultProfile());
    if ((await db.categories.count()) === 0) await categoryRepo.putMany(defaultCategories());
  });
}

/** Borra todos los datos locales (Perfil → Restablecer). */
export async function resetAll(): Promise<void> {
  await Promise.all(db.tables.map((t) => t.clear()));
  await ensureSeed();
}
