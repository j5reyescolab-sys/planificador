import { weekCapacity } from './availability';
import { buildFromPreset } from './applyPreset';
import { defaultProfile } from './defaults';
import { checkFeasibility } from './feasibility';
import { PRESETS, type Persona } from './presets';
import { FixedSchedule, Goal } from './types';

describe('presets', () => {
  for (const k of Object.keys(PRESETS) as Persona[]) {
    it(`${k}: datos válidos y semana viable`, () => {
      const { profile, fixed, goals } = buildFromPreset(defaultProfile(), k);
      fixed.forEach((f) => FixedSchedule.parse(f));
      goals.forEach((g) => Goal.parse(g));
      expect(checkFeasibility(profile, weekCapacity(profile, fixed), goals).ok).toBe(true);
    });
  }
});
