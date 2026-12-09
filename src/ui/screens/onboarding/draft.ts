import type { FixedSchedule, Goal, UserProfile } from '../../../domain/types';

/** Borrador del onboarding: no se guarda hasta pulsar "Empezar". */
export interface Draft { profile: UserProfile; fixed: FixedSchedule[]; goals: Goal[] }

export interface StepProps { draft: Draft; set: (d: Draft) => void }

export function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
}
