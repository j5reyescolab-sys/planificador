import { defaultCategories } from './defaults';
import { hoursByCategory, monthlyEvolution, rewards } from './stats';
import type { Goal, PlanBlock, Task } from './types';

const cats = defaultCategories();
const blk = (date: string, o: Partial<PlanBlock> = {}): PlanBlock => ({ id: Math.random() + '',
  date, start: '10:00', end: '11:00', source: 'goal', refId: 'g1', categoryId: cats[0].id,
  locked: false, status: 'planned', ...o });
const goal: Goal = { id: 'g1', title: 'X', categoryId: cats[0].id, minutesPerSession: 60,
  sessionsPerWeek: 1, preferredWindow: 'any', essential: false, protected: false, active: true };
const task = (st: Task['status'], doneAt?: string): Task => ({ id: 't', title: 't',
  categoryId: 'c', durationMin: 30, priority: 2, status: st, splittable: true,
  createdAt: '2026-01-01', doneAt });

describe('estadísticas', () => {
  it('suma horas por categoría, hechas vs planificadas, sin saltadas', () => {
    const r = hoursByCategory([blk('2026-12-08', { status: 'done' }), blk('2026-12-09'),
      blk('2026-12-09', { status: 'skipped' }), blk('2026-12-09', { source: 'break' })],
    cats, '2026-12-07', '2026-12-13');
    expect(r[0].plannedMin).toBe(120);
    expect(r[0].doneMin).toBe(60);
    expect(r.find((x) => x.name === 'Descanso')?.plannedMin).toBe(60);
  });
  it('evolución mensual', () => {
    const m = monthlyEvolution([blk('2026-11-03', { status: 'done' }),
      blk('2026-12-02', { status: 'done' }), blk('2026-12-03', { status: 'done' })],
    [task('done', '2026-12-05T10:00')], 3, '2026-12-09');
    expect(m.map((x) => x.month)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(m.map((x) => x.doneMin)).toEqual([0, 60, 120]);
    expect(m[2].tasks).toBe(1);
  });
  it('premios', () => {
    const now = { date: '2026-12-09', minute: 600 };
    const r = rewards([goal], [blk('2026-12-08', { status: 'done' })], [task('done')], now);
    expect(r.find((x) => x.id === 'first')!.earned).toBe(true);
    expect(r.find((x) => x.id === 't10')!.progress).toBeCloseTo(0.1);
    expect(r.find((x) => x.id === 'w4')!.earned).toBe(false);
  });
});
