import { newId } from './ids';
import { PRESETS, type Persona } from './presets';
import type { FixedSchedule, Goal, UserProfile } from './types';

/** Construye perfil, horarios fijos y objetivos iniciales a partir de un perfil base. */
export function buildFromPreset(base: UserProfile, persona: Persona) {
  const p = PRESETS[persona];
  const profile: UserProfile = { ...base, ...p.profile, persona };
  const fixed: FixedSchedule[] = p.fixed.map((f) => ({ ...f, id: newId('fix') }));
  const goals: Goal[] = p.goals.map((g) => ({ ...g, id: newId('goal') }));
  return { profile, fixed, goals };
}
