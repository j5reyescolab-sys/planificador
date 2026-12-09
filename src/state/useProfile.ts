import { create } from 'zustand';
import type { Category, FixedSchedule, Goal, UserProfile } from '../domain/types';
import { db } from '../data/db';
import { KIND_ORDER } from '../domain/defaults';
import {
  categoryRepo, ensureSeed, fixedRepo, goalRepo, profileRepo, resetAll,
} from '../data/repos';

interface ProfileState {
  ready: boolean;
  profile: UserProfile | null;
  categories: Category[];
  fixed: FixedSchedule[];
  goals: Goal[];
  load: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  saveCategory: (c: Category) => Promise<void>;
  saveFixed: (f: FixedSchedule) => Promise<void>;
  removeFixed: (id: string) => Promise<void>;
  saveGoal: (g: Goal) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
  /** Guarda de una vez el resultado del onboarding (reemplaza fijos y objetivos). */
  completeOnboarding: (d: { profile: UserProfile; fixed: FixedSchedule[]; goals: Goal[] })
    => Promise<void>;
  reset: () => Promise<void>;
}

/** Estado del perfil. La fuente de verdad es IndexedDB; esto es su caché en memoria. */
export const useProfile = create<ProfileState>((set, get) => ({
  ready: false,
  profile: null,
  categories: [],
  fixed: [],
  goals: [],
  async load() {
    await ensureSeed();
    const [profile, categories, fixed, goals] = await Promise.all([
      profileRepo.get('me'), categoryRepo.all(), fixedRepo.all(), goalRepo.all(),
    ]);
    categories.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
    set({ ready: true, profile: profile ?? null, categories, fixed, goals });
  },
  async updateProfile(patch) {
    const cur = get().profile;
    if (!cur) return;
    const profile = await profileRepo.put({ ...cur, ...patch });
    set({ profile });
  },
  async saveCategory(c) {
    const saved = await categoryRepo.put(c);
    set({ categories: upsert(get().categories, saved) });
  },
  async saveFixed(f) {
    const saved = await fixedRepo.put(f);
    set({ fixed: upsert(get().fixed, saved) });
  },
  async removeFixed(id) {
    await fixedRepo.remove(id);
    set({ fixed: get().fixed.filter((f) => f.id !== id) });
  },
  async saveGoal(g) {
    const saved = await goalRepo.put(g);
    set({ goals: upsert(get().goals, saved) });
  },
  async removeGoal(id) {
    await goalRepo.remove(id);
    set({ goals: get().goals.filter((g) => g.id !== id) });
  },
  async completeOnboarding({ profile, fixed, goals }) {
    await db.transaction('rw', db.profile, db.fixedSchedules, db.goals, async () => {
      await db.fixedSchedules.clear();
      await db.goals.clear();
      await profileRepo.put({ ...profile, onboarded: true });
      await fixedRepo.putMany(fixed);
      await goalRepo.putMany(goals);
    });
    await get().load();
  },
  async reset() {
    await resetAll();
    await get().load();
  },
}));

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  return i < 0 ? [...list, item] : list.map((x, j) => (j === i ? item : x));
}
