import { parseQuickTask } from './quickTask';

const TODAY = '2026-12-09'; // miércoles
const p = (t: string) => parseQuickTask(t, TODAY);

describe('frase → tarea', () => {
  it('extrae fecha, duración, prioridad y categoría', () => {
    const r = p('Editar el vídeo del canal mañana 2 horas urgente e importante');
    expect(r).toMatchObject({
      title: 'Editar el vídeo del canal', durationMin: 120, deadline: '2026-12-10',
      priority: 1, kind: 'project',
    });
  });
  it('quita muletillas y entiende "enviar una factura el viernes"', () => {
    const r = p('Tengo que enviar una factura el viernes');
    expect(r).toMatchObject({ title: 'Enviar una factura', deadline: '2026-12-11', kind: 'work' });
    expect(r.found.deadline).toBe(true);
  });
  it('duraciones coloquiales', () => {
    expect(p('entrenar una hora').durationMin).toBe(60);
    expect(p('leer media hora').durationMin).toBe(30);
    expect(p('comprar comida 45 min').durationMin).toBe(45);
    expect(p('reunión 1h30').durationMin).toBe(90);
    expect(p('estudiar hora y media').durationMin).toBe(90);
    expect(p('limpiar 1,5 horas').durationMin).toBe(90);
  });
  it('fechas: hoy, pasado mañana, día de la semana, día del mes, dd/mm', () => {
    expect(p('llamar a Ana hoy').deadline).toBe(TODAY);
    expect(p('llamar a Ana pasado mañana').deadline).toBe('2026-12-11');
    expect(p('pagar el lunes').deadline).toBe('2026-12-14');
    // Hoy es miércoles: "el miércoles" es el siguiente.
    expect(p('pagar el miércoles').deadline).toBe('2026-12-16');
    expect(p('entregar el 15').deadline).toBe('2026-12-15');
    expect(p('entregar el 3').deadline).toBe('2027-01-03');
    expect(p('entregar 20 de diciembre').deadline).toBe('2026-12-20');
    expect(p('entregar 3/1').deadline).toBe('2027-01-03');
    expect(p('entregar en 3 días').deadline).toBe('2026-12-12');
    expect(p('planificar la semana que viene').deadline).toBe('2026-12-14');
  });
  it('prioridad por palabras y por cercanía de la fecha', () => {
    expect(p('pagar luz urgente').priority).toBe(3);
    expect(p('proyecto importante').priority).toBe(2);
    expect(p('ordenar cajones cuando pueda').priority).toBe(4);
    expect(p('tarea para mañana').priority).toBe(3);
    expect(p('tarea sin nada').priority).toBe(2);
  });
  it('repeticiones', () => {
    expect(p('regar plantas cada lunes').recurrence)
      .toEqual({ freq: 'weekly', interval: 1, byWeekday: [0] });
    expect(p('meditar todos los días 10 min').recurrence)
      .toEqual({ freq: 'daily', interval: 1 });
    expect(p('revisar cuentas cada mes').recurrence).toEqual({ freq: 'monthly', interval: 1 });
    expect(p('cada lunes regar').deadline).toBeUndefined(); // "cada lunes" no es una fecha límite
  });
  it('sin pistas: valores por defecto razonables', () => {
    expect(p('Pensar el guion'))
      .toMatchObject({ durationMin: 30, priority: 2, title: 'Pensar el guion' });
  });
});
