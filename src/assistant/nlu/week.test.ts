import { isWeekTalk, parseWeek } from './week';

const TODAY = '2026-12-09'; // miércoles
const parse = (t: string) => parseWeek(t, TODAY, '07:00', '23:00');

describe('contar la semana', () => {
  it('detecta varios compromisos con días y horas', () => {
    const t = 'Esta semana tengo trabajo el jueves de 9 a 15, el viernes dentista a las 5 '
      + 'y el sábado viaje todo el día';
    expect(isWeekTalk(t)).toBe(true);
    const r = parse(t);
    expect(r.missing).toEqual([]);
    expect(r.events.map((e) => [e.title, e.date, e.start, e.end])).toEqual([
      ['Trabajo', '2026-12-10', '09:00', '15:00'],
      ['Dentista', '2026-12-11', '17:00', '18:00'],
      ['Viaje', '2026-12-12', '07:00', '23:00'],
    ]);
  });
  it('rangos de días, listas y sin hora', () => {
    const r = parse('Esta semana tengo reunión de jueves a viernes de 10 a 12 '
      + 'y el sábado y el domingo comida familiar');
    expect(r.events.map((e) => e.date)).toEqual(['2026-12-10', '2026-12-11']);
    expect(r.missing.map((m) => m.date)).toEqual(['2026-12-12', '2026-12-13']);
  });
  it('ignora días ya pasados y la semana que viene cuenta desde su lunes', () => {
    expect(parse('Esta semana tengo gimnasio el lunes a las 6').skipped).toBe(1);
    const n = parse('La semana que viene tengo médico el martes a las 4');
    expect(n.events[0].date).toBe('2026-12-15');
  });
});
