import { dueCheckins, startingSoon } from './checkin';
import { constancy, dayMark, goalHistory, goalWeek, overallHistory, weekStreak } from './progress';
import type { Goal, PlanBlock } from './types';

const g = { id: 'g', title: 'Entrenar', sessionsPerWeek: 3, active: true } as Goal;
const blk = (id: string, date: string, status: PlanBlock['status'], start = '18:00',
  end = '19:00'): PlanBlock =>
  ({ id, date, start, end, source: 'goal', refId: 'g', locked: false, status });
const NOW = { date: '2026-12-09', minute: 20 * 60 }; // miércoles 20:00

describe('progreso', () => {
  it('marca cada día: hecho, fallado, pendiente de confirmar o por venir', () => {
    const w = goalWeek(g, [
      blk('1', '2026-12-07', 'done'), blk('2', '2026-12-08', 'skipped'),
      blk('3', '2026-12-09', 'planned'), blk('4', '2026-12-11', 'planned'),
    ], '2026-12-07', NOW);
    expect(w.marks).toEqual(['done', 'missed', 'pending', 'none', 'upcoming', 'none', 'none']);
    expect(w).toMatchObject({ done: 1, missed: 1, pending: 1, upcoming: 1, target: 3, met: false });
  });
  it('un bloque de hoy que acaba más tarde sigue "por venir"', () => {
    expect(dayMark([blk('x', NOW.date, 'planned', '21:00', '22:00')], NOW.date, NOW))
      .toBe('upcoming');
  });
  it('cumplir el objetivo semanal', () => {
    const bs = ['07', '08', '09'].map((d) => blk(d, `2026-12-${d}`, 'done'));
    expect(goalWeek(g, bs, '2026-12-07', NOW).met).toBe(true);
  });
  it('historial: omite semanas anteriores al primer plan y calcula la racha', () => {
    const bs = [
      ...['23', '24', '25'].map((d) => blk(`a${d}`, `2026-11-${d}`, 'done')), // sem 23 nov
      ...['30'].map((d) => blk(`b${d}`, `2026-11-${d}`, 'skipped')),
      ...['07', '08', '09'].map((d) => blk(`c${d}`, `2026-12-${d}`, 'done')),
    ];
    const h = goalHistory(g, bs, 8, NOW);
    expect(h.map((w) => w.weekStart)).toEqual(['2026-11-23', '2026-11-30', '2026-12-07']);
    expect(weekStreak(h, NOW)).toBe(1); // la semana del 30/11 falló: corta la racha
    expect(constancy(h)).toBe(Math.round((6 / 7) * 100));
  });
  it('la semana en curso sin cumplir no rompe la racha', () => {
    const bs = [...['23', '24', '25'].map((d) => blk(`a${d}`, `2026-11-${d}`, 'done')),
      ...['30', '01', '02'].map((d, i) =>
        blk(`b${d}`, i === 0 ? '2026-11-30' : `2026-12-${d}`, 'done')),
      blk('c', '2026-12-07', 'done')];
    expect(weekStreak(goalHistory(g, bs, 8, NOW), NOW)).toBe(2);
  });
  it('total semanal de todos los objetivos', () => {
    const o = overallHistory([g], [blk('1', '2026-12-07', 'done')], 2, NOW);
    expect(o).toHaveLength(2);
    expect(o[0].target).toBe(0); // semana sin sesiones: sin meta
    expect(o[1]).toMatchObject({ done: 1, target: 3, weekStart: '2026-12-07' });
  });
});

describe('confirmaciones', () => {
  const bs = [blk('old', '2026-12-08', 'planned'),
    blk('past', '2026-12-09', 'planned', '10:00', '11:00'),
    { ...blk('later', '2026-12-09', 'planned', '21:00', '22:00'), refId: 'h' },
    blk('ok', '2026-12-08', 'done'),
    blk('ancient', '2026-11-01', 'planned')];
  it('pregunta por lo que ya terminó y no se ha respondido, lo más reciente primero', () => {
    expect(dueCheckins(bs, NOW).map((g) => g.ids[0])).toEqual(['past', 'old']);
  });
  it('una sesión partida en trozos se pregunta una vez, cuando acaba el último', () => {
    const a = blk('a', '2026-12-09', 'planned', '09:00', '10:30');
    const b = blk('b', '2026-12-09', 'planned', '12:00', '13:00');
    const c = blk('c', '2026-12-09', 'planned', '21:00', '22:00');
    expect(dueCheckins([a, b, c], NOW)).toHaveLength(0); // falta el último trozo (21:00)
    const g = dueCheckins([a, b], NOW);
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ ids: ['a', 'b'], start: '09:00', end: '13:00' });
  });
  it('avisa de lo que empieza en los próximos minutos', () => {
    expect(startingSoon(bs, { date: '2026-12-09', minute: 20 * 60 + 57 }).map((b) => b.id))
      .toEqual(['later']);
    expect(startingSoon(bs, NOW)).toHaveLength(0);
  });
});
