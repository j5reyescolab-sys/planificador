import { weekCapacity } from './availability';
import { defaultProfile } from './defaults';
import { checkFeasibility } from './feasibility';
import type { Goal } from './types';

const goal = (id: string, min: number, n: number): Goal => ({
  id, title: id, categoryId: 'cat_sport', minutesPerSession: min, sessionsPerWeek: n,
  preferredWindow: 'any', essential: false, protected: false, active: true,
});

describe('feasibility', () => {
  const p = defaultProfile(); // 835 min libres al día sin fijos
  const week = weekCapacity(p, []);

  it('acepta una semana razonable', () => {
    const f = checkFeasibility(p, week, [goal('a', 60, 4), goal('b', 120, 5)]);
    expect(f.demand).toBe(840);
    expect(f.ok).toBe(true);
  });
  it('rechaza si la demanda supera lo utilizable (con margen)', () => {
    const f = checkFeasibility(p, week, [goal('x', 720, 7)]);
    expect(f.ok).toBe(false);
    expect(f.balance).toBeLessThan(0);
  });
  it('detecta sesiones que no caben en ningún día', () => {
    const f = checkFeasibility(p, week, [goal('long', 900, 1)]);
    expect(f.issues).toEqual([{ goalId: 'long', daysThatFit: 0 }]);
    expect(f.ok).toBe(false);
  });
  it('ignora objetivos inactivos', () => {
    const g = { ...goal('off', 720, 7), active: false };
    expect(checkFeasibility(p, week, [g]).demand).toBe(0);
  });
});
