import { parseCreate } from './create';

const TODAY = '2026-12-09';

describe('crear tareas por voz', () => {
  it('separa varias tareas, expande cantidades y detecta el límite', () => {
    const r = parseCreate('Mañana tengo que editar dos vídeos, entrenar una hora, '
      + 'comprar comida y enviar una factura. Quiero terminar de trabajar antes de las seis',
    TODAY);
    expect(r.drafts.map((d) => d.title)).toEqual(['Editar vídeo (1/2)', 'Editar vídeo (2/2)',
      'Entrenar', 'Comprar comida', 'Enviar una factura']);
    expect(r.drafts.every((d) => d.deadline === '2026-12-10')).toBe(true);
    expect(r.drafts.every((d) => d.notBefore === '2026-12-10')).toBe(true);
    expect(r.drafts.find((d) => d.title === 'Entrenar')!.durationMin).toBe(60);
    expect(r.limits).toEqual([{ date: '2026-12-10', kind: 'focusEnd', time: '18:00' }]);
  });
  it('«para el viernes» es fecha límite, no día fijo', () => {
    const r = parseCreate('Tengo que enviar el presupuesto para el viernes', TODAY);
    expect(r.drafts).toHaveLength(1);
    expect(r.drafts[0].deadline).toBe('2026-12-11');
    expect(r.drafts[0].notBefore).toBeUndefined();
  });
});
