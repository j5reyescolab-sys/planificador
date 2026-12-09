import { coveredMin, dayCapacity } from './availability';
import { defaultProfile } from './defaults';
import type { FixedSchedule } from './types';

const work: FixedSchedule = {
  id: 'w', title: 'Trabajo', categoryId: 'cat_work', days: [0, 1, 2, 3, 4],
  start: '09:00', end: '14:00', commuteMin: 30,
};

describe('availability', () => {
  it('une intervalos solapados', () => {
    expect(coveredMin([[0, 60], [30, 90], [120, 150]])).toBe(120);
  });
  it('descuenta fijos, trayectos y comidas', () => {
    const p = defaultProfile(); // 16 h despierto, comidas 125 min
    const mon = dayCapacity(p, [work], 0);
    expect(mon.fixed).toBe(300);
    expect(mon.commute).toBe(60);
    expect(mon.free).toBe(960 - 300 - 60 - 125);
    const sun = dayCapacity(p, [work], 6);
    expect(sun.free).toBe(960 - 125);
    expect(sun.isRestDay).toBe(true);
  });
});
