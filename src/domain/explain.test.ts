import { defaultCategories, defaultProfile } from './defaults';
import { explainPlan } from './explain';
import type { Goal, PlanBlock } from './types';

const cats = defaultCategories();
const proj = cats.find((c) => c.kind === 'project')!;
const goal = (o: Partial<Goal>): Goal => ({ id: 'g', title: 'TFM', categoryId: proj.id,
  minutesPerSession: 60, sessionsPerWeek: 3, preferredWindow: 'any', essential: false,
  protected: false, active: true, ...o });
const blk = (date: string, g = 'g'): PlanBlock => ({ id: date + g, date, start: '17:00',
  end: '18:00', source: 'goal', refId: g, categoryId: proj.id, locked: false, status: 'planned' });
const p = defaultProfile();

describe('explicaciones del plan', () => {
  it('justifica y aconseja con datos reales', () => {
    const [i] = explainPlan([goal({ minutesPerSession: 30, sessionsPerWeek: 4 })], cats, p,
      [blk('2026-12-07'), blk('2026-12-08'), blk('2026-12-09'), blk('2026-12-10')]);
    expect(i.why[0]).toContain('4 días');
    expect(i.why.join(' ')).toContain('concentración');
    expect(i.tip?.apply).toEqual({ minutesPerSession: 60, sessionsPerWeek: 2 });
  });
  it('avisa del riesgo de una sola sesión y de días con 3 temas', () => {
    const gs = [goal({ minutesPerSession: 180, sessionsPerWeek: 1 }),
      goal({ id: 'a', title: 'A' }), goal({ id: 'b', title: 'B' })];
    const out = explainPlan(gs, cats, p, [blk('2026-12-07'), blk('2026-12-07', 'a'),
      blk('2026-12-07', 'b')]);
    expect(out[0].tip?.apply).toEqual({ minutesPerSession: 90, sessionsPerWeek: 2 });
    expect(out.at(-1)!.title).toBe('Días con muchos temas');
  });
});
