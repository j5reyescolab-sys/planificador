import { buildFromPreset } from '../domain/applyPreset';
import { defaultCategories, defaultProfile } from '../domain/defaults';
import type { Goal, Task } from '../domain/types';
import { emptyContext, reply } from './dialog';
import type { Context, Reply } from './types';
import type { World } from './world';

const b = buildFromPreset(defaultProfile(), 'freelancer');
const cats = defaultCategories();
const proj = cats.find((c) => c.kind === 'project')!;
const sport = cats.find((c) => c.kind === 'sport')!;
const goals: Goal[] = [
  { id: 'g1', title: 'Proyecto personal', categoryId: proj.id, minutesPerSession: 120,
    sessionsPerWeek: 4, preferredWindow: 'any', essential: false, protected: false, active: true },
  { id: 'g2', title: 'Entrenar', categoryId: sport.id, minutesPerSession: 60,
    sessionsPerWeek: 3, preferredWindow: 'any', essential: false, protected: false, active: true },
];
const task = (id: string, title: string): Task => ({ id, title, categoryId: 'cat_work',
  durationMin: 60, priority: 2, status: 'pending', splittable: true, createdAt: '2026-12-01' });
const world = (tasks: Task[] = []): World => ({ today: '2026-12-09', nowMin: 600,
  profile: b.profile, categories: cats, fixed: b.fixed, goals, tasks, events: [], limits: [],
  blocks: [], weekStart: '2026-12-07' });

function talk(w: World, ...said: string[]): Reply[] {
  let ctx: Context = { ...emptyContext(), lastTaskIds: w.tasks.map((t) => t.id) };
  return said.map((s) => {
    const r = reply(s, w, ctx);
    ctx = { ...ctx, ...r.ctx, pending: r.pending === undefined ? ctx.pending : r.pending };
    return r;
  });
}

describe('asistente: conversación', () => {
  it('propone subir horas y respeta «sin quitarme los entrenamientos»', () => {
    const [a, c] = talk(world(), 'Esta semana quiero dedicar más tiempo a mi proyecto personal',
      'Sí, pero sin quitarme los entrenamientos');
    expect(a.text).toContain('8 h');
    expect(a.text).toContain('12 h');
    expect(c.effect).toEqual({ type: 'goalTime', goalId: 'g1', perWeek: 6, protectOthers: true });
    expect(c.text).toContain('sin modificar tus entrenamientos');
  });
  it('crea un hábito preguntando lo que falta', () => {
    const [a, c, d] = talk(world(), 'quiero entrenar 3 veces por semana', '1 hora', 'sí');
    expect(a.text).toContain('Cuánto dura');
    expect(c.text).toContain('3 veces por semana');
    expect(d.effect).toMatchObject({ type: 'createGoal', title: 'Entrenar', perWeek: 3, minutes: 60 });
  });
  it('«pásalo al viernes» usa la última tarea y «borra» pide confirmación', () => {
    const w = world([task('t1', 'Enviar factura')]);
    const [, b2, c] = talk(w, '¿qué tengo hoy?', 'pásalo al viernes',
      'borra la tarea de la factura');
    expect(b2.effect).toEqual({ type: 'rescheduleTask', taskIds: ['t1'], notBefore: '2026-12-11' });
    expect(c.pending?.kind).toBe('confirm');
  });
  it('un evento sin hora pregunta la hora', () => {
    const [a, b2] = talk(world(), 'reunión con el cliente mañana', 'a las cinco');
    expect(a.text).toContain('¿A qué hora');
    expect(b2.effect).toMatchObject({ type: 'createEvent',
      event: { date: '2026-12-10', start: '17:00', end: '18:00' } });
  });
  it('responde consultas con datos reales y reorganiza', () => {
    const w = world();
    const [a, b2, c] = talk(w, '¿qué tengo hoy?', '¿cuándo tengo un hueco de dos horas?',
      'he perdido dos horas, reorganiza');
    expect(a.text).toContain('nada planificado hoy');
    expect(b2.text).toContain('libre');
    expect(c.effect).toEqual({ type: 'reorganize', lostMin: 120 });
  });
  it('cuenta la semana: pregunta la hora que falta y recoloca todo', () => {
    const [a, b2] = talk(world(), 'Esta semana tengo dentista el jueves y trabajo el viernes de 9 a 15',
      'a las cinco');
    expect(a.text).toContain('¿A qué hora es «Dentista»');
    expect(b2.effect).toMatchObject({ type: 'createEvents' });
    const evs = (b2.effect as { events: Array<{ title: string; start: string }> }).events;
    expect(evs.map((e) => `${e.title} ${e.start}`).sort()).toEqual(['Dentista 17:00', 'Trabajo 09:00']);
  });
});
