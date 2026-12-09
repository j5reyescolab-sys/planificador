import { create } from 'zustand';
import type { Category, FixedSchedule, UserProfile } from '../domain/types';
import { KIND_ORDER } from '../domain/defaults';
import {
  categoryRepo, ensureSeed, fixedRepo, profileRepo, resetAll,
} from '../data/repos';

interface ProfileState {
  ready: boolean;
  profile: UserProfile | null;
  categories: Category[];
  fixed: FixedSchedule[];
  load: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  saveCategory: (c: Category) => Promise<void>;
  saveFixed: (f: FixedSchedule) => Promise<void>;
  removeFixed: (id: string) => Promise<void>;
  reset: () => Promise<void>;
}

/** Estado del perfil. La fuente de verdad es IndexedDB; esto es su caché en memoria. */
export const useProfile = create<ProfileState>((set, get) => ({
  ready: false,
  profile: null,
  categories: [],
  fixed: [],
  async load() {
    await ensureSeed();
    const [profile, categories, fixed] = await Promise.all([
      profileRepo.get('me'), categoryRepo.all(), fixedRepo.all(),
    ]);
    categories.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
    set({ ready: true, profile: profile ?? null, categories, fixed });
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
  async reset() {
    await resetAll();
    await get().load();
  },
}));

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  return i < 0 ? [...list, item] : list.map((x, j) => (j === i ? item : x));
}
