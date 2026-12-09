import { describeRecurrence, nextDate, spawnNext } from './recurrence';
import type { Task } from './types';

const t = (o: Partial<Task>): Task => ({
  id: 'a', title: 'x', categoryId: 'cat_home', durationMin: 30, priority: 2, status: 'done',
  splittable: true, createdAt: '2026-12-01', ...o,
});

describe('repeticiones', () => {
  it('diaria, semanal, por día y mensual (con fin de mes)', () => {
    expect(nextDate({ freq: 'daily', interval: 2 }, '2026-12-09')).toBe('2026-12-11');
    expect(nextDate({ freq: 'weekly', interval: 1 }, '2026-12-09')).toBe('2026-12-16');
    expect(nextDate({ freq: 'weekly', interval: 1, byWeekday: [0, 4] }, '2026-12-09'))
      .toBe('2026-12-11');
    expect(nextDate({ freq: 'monthly', interval: 1 }, '2026-01-31')).toBe('2026-02-28');
  });
  it('respeta la fecha de fin', () => {
    expect(nextDate({ freq: 'daily', interval: 1, until: '2026-12-09' }, '2026-12-09')).toBeNull();
  });
  it('crea la siguiente ocurrencia pendiente a partir de hoy si se completa tarde', () => {
    const n = spawnNext(t({ deadline: '2026-12-01', recurrence: { freq: 'weekly', interval: 1 } }),
      '2026-12-09')!;
    expect(n).toMatchObject({ status: 'pending', deadline: '2026-12-16' });
    expect(n.id).not.toBe('a');
  });
  it('sin repetición no crea nada; describe en español', () => {
    expect(spawnNext(t({}), '2026-12-09')).toBeNull();
    expect(describeRecurrence({ freq: 'weekly', interval: 1, byWeekday: [0] })).toBe('Cada lunes');
  });
});
