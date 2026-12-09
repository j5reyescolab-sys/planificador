import { canPlace, goalProgress, monthGrid, movedBlock, weekDates } from './calendar';
import { defaultProfile } from './defaults';
import type { Goal, PlanBlock } from './types';

const blk = (id: string, date: string, start: string, end: string,
  o: Partial<PlanBlock> = {}): PlanBlock =>
  ({ id, date, start, end, source: 'goal', locked: false, status: 'planned', ...o });
const p = defaultProfile(); // 07:30 – 23:30

describe('calendario', () => {
  const a = blk('a', '2026-12-09', '10:00', '11:00');
  const meal = blk('m', '2026-12-09', '14:00', '15:00', { source: 'meal' });

  it('permite mover a un hueco libre y bloquea el bloque movido', () => {
    expect(canPlace([a, meal], a, '2026-12-09', 12 * 60, p).ok).toBe(true);
    const m = movedBlock(a, '2026-12-10', 12 * 60);
    expect(m).toMatchObject({ date: '2026-12-10', start: '12:00', end: '13:00', locked: true });
  });
  it('rechaza solapes y horas fuera del horario despierto', () => {
    expect(canPlace([a, meal], a, '2026-12-09', 14 * 60 + 30, p).ok).toBe(false);
    expect(canPlace([a, meal], a, '2026-12-09', 6 * 60, p).ok).toBe(false);
    expect(canPlace([a, meal], a, '2026-12-09', 23 * 60, p).ok).toBe(false);
  });
  it('ignora los descansos y a sí mismo', () => {
    const brk = blk('b', '2026-12-09', '11:00', '11:10', { source: 'break' });
    expect(canPlace([a, brk], a, '2026-12-09', 11 * 60, p).ok).toBe(true);
    expect(canPlace([a], a, '2026-12-09', 10 * 60, p).ok).toBe(true);
  });
  it('cuadrícula mensual de 42 días empezando en lunes', () => {
    const g = monthGrid('2026-12-15');
    expect(g).toHaveLength(42);
    expect(g[0]).toBe('2026-11-30');
    expect(g).toContain('2026-12-31');
  });
  it('semana de lunes a domingo', () => {
    const w = weekDates('2026-12-09');
    expect([w[0], w[6]]).toEqual(['2026-12-07', '2026-12-13']);
  });
  it('progreso por objetivo cuenta días con sesión', () => {
    const g = { id: 'g', sessionsPerWeek: 3, active: true } as Goal;
    const bs = [blk('1', '2026-12-07', '10:00', '11:00', { refId: 'g', status: 'done' }),
      blk('2', '2026-12-07', '12:00', '13:00', { refId: 'g', status: 'done' }),
      blk('3', '2026-12-09', '10:00', '11:00', { refId: 'g' })];
    expect(goalProgress(bs, [g])[0]).toMatchObject({ planned: 2, done: 1, target: 3 });
  });
});
