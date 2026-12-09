import { buildFromPreset } from '../applyPreset';
import { defaultCategories, defaultProfile } from '../defaults';
import { blockSpan, toMin } from '../time';
import type { PlanBlock, Task } from '../types';
import { generateWeekPlan } from './index';
import type { EngineInput } from './types';

const MON = '2026-12-07';
const cats = defaultCategories();

type Persona = 'employee' | 'freelancer' | 'student' | 'custom';

function input(persona: Persona, over: Partial<EngineInput> = {}) {
  const b = buildFromPreset(defaultProfile(), persona);
  return {
    ...b, tasks: [], events: [], categories: cats, weekStart: MON,
    now: { date: MON, minute: 0 }, keep: [], ...over,
  } satisfies EngineInput;
}
const task = (id: string, o: Partial<Task> = {}): Task => ({
  id, title: id, categoryId: 'cat_work', durationMin: 60, priority: 2, status: 'pending',
  splittable: true, createdAt: '2026-12-01', ...o,
});
const planned = (bs: PlanBlock[]) => bs.filter((b) => b.source === 'goal' || b.source === 'task');
const iv = (b: PlanBlock): [number, number] => [toMin(b.start), toMin(b.start) + blockSpan(b)];

describe('motor de planificación', () => {
  it('no solapa nada y respeta sueño, fijos y comidas', () => {
    for (const persona of ['employee', 'freelancer', 'student'] as const) {
      const i = input(persona);
      const r = generateWeekPlan(i);
      expect(r.status).toBe('ok');
      const wake = toMin(i.profile.wakeTime);
      for (const date of new Set(r.blocks.map((b) => b.date))) {
        const day = r.blocks.filter((b) => b.date === date).map(iv).sort((a, b) => a[0] - b[0]);
        day.forEach(([s], k) => {
          expect(s).toBeGreaterThanOrEqual(wake);
          if (k) expect(s).toBeGreaterThanOrEqual(day[k - 1][1]);
        });
      }
    }
  });

  it('coloca cada sesión de cada objetivo y nunca dos del mismo objetivo el mismo día', () => {
    const i = input('employee');
    const r = generateWeekPlan(i);
    for (const g of i.goals) {
      const dates = new Set(r.blocks.filter((b) => b.refId === g.id).map((b) => b.date));
      expect(dates.size).toBe(g.sessionsPerWeek);
    }
  });

  it('no pone trabajo/estudio/proyecto en días de descanso', () => {
    const i = input('employee'); // descansa sábado y domingo
    const r = generateWeekPlan(i);
    const proyecto = i.goals.find((g) => g.title === 'Proyecto personal')!;
    const days = r.blocks.filter((b) => b.refId === proyecto.id).map((b) => b.date);
    expect(days.some((d) => d === '2026-12-12' || d === '2026-12-13')).toBe(false);
  });

  it('deja margen: lo planificado no supera el tiempo libre menos el margen', () => {
    const i = input('freelancer');
    const r = generateWeekPlan(i);
    const used = planned(r.blocks).reduce((a, b) => a + blockSpan(b), 0);
    expect(used / r.feasibility.free).toBeLessThan(1 - i.profile.slackPercent / 200);
  });

  it('semana imposible: no genera plan y propone ajustes', () => {
    const i = input('employee');
    i.goals.push({ ...i.goals[0], id: 'x', title: 'Mucho', minutesPerSession: 480,
      sessionsPerWeek: 7, essential: false, protected: false });
    const r = generateWeekPlan(i);
    expect(r.status).toBe('infeasible');
    expect(r.blocks).toHaveLength(0);
    expect(r.suggestions.length).toBeGreaterThan(0);
  });

  it('tarea urgente e importante con fecha límite mañana va antes de esa fecha', () => {
    const r = generateWeekPlan(input('employee', {
      tasks: [task('factura', { priority: 1, deadline: '2026-12-08' })],
    }));
    const b = r.blocks.find((x) => x.refId === 'factura')!;
    expect(b.date <= '2026-12-08').toBe(true);
    expect(r.unplaced).toHaveLength(0);
  });

  it('tarea que no cabe antes de su fecha se informa, no se fuerza', () => {
    const r = generateWeekPlan(input('employee', {
      tasks: [task('enorme', { durationMin: 1200, splittable: false, deadline: '2026-12-07' })],
    }));
    expect(r.unplaced.map((u) => u.refId)).toContain('enorme');
    expect(r.suggestions.join(' ')).toContain('enorme');
  });

  it('las tareas hechas no se planifican y las vencidas avisan', () => {
    const r = generateWeekPlan(input('employee', {
      now: { date: '2026-12-09', minute: 600 },
      tasks: [task('hecha', { status: 'done' }),
        task('vieja', { priority: 3, deadline: '2026-12-01' })],
    }));
    expect(r.blocks.some((b) => b.refId === 'hecha')).toBe(false);
    expect(r.warnings.join(' ')).toContain('vieja');
    expect(r.blocks.some((b) => b.refId === 'vieja')).toBe(true);
  });

  it('a mitad de semana no coloca nada en el pasado', () => {
    const now = { date: '2026-12-09', minute: 14 * 60 + 7 };
    const r = generateWeekPlan(input('freelancer', { now }));
    expect(r.blocks.every((b) => b.date >= '2026-12-09')).toBe(true);
    const today = planned(r.blocks).filter((b) => b.date === '2026-12-09');
    today.forEach((b) => expect(toMin(b.start)).toBeGreaterThanOrEqual(14 * 60 + 15));
  });

  it('conserva y cuenta las sesiones ya hechas', () => {
    const i = input('employee');
    const sport = i.goals.find((g) => g.title === 'Entrenar')!;
    const done: PlanBlock = { id: 'd', date: MON, start: '18:00', end: '19:00', source: 'goal',
      refId: sport.id, locked: true, status: 'done' };
    const r = generateWeekPlan({ ...i, keep: [done] });
    const dates = new Set(r.blocks.filter((b) => b.refId === sport.id).map((b) => b.date));
    expect(dates.size).toBe(sport.sessionsPerWeek - 1);
    expect(dates.has(MON)).toBe(false);
  });

  it('una sesión saltada no cuenta: el motor intenta recuperarla otro día', () => {
    const i = input('employee');
    const sport = i.goals.find((g) => g.title === 'Entrenar')!;
    const skipped: PlanBlock = { id: 's', date: MON, start: '18:00', end: '19:00',
      source: 'goal', refId: sport.id, locked: true, status: 'skipped' };
    const r = generateWeekPlan({ ...i, keep: [skipped] });
    const dates = new Set(r.blocks.filter((b) => b.refId === sport.id).map((b) => b.date));
    expect(dates.size).toBe(sport.sessionsPerWeek);
    expect(dates.has(MON)).toBe(false);
  });

  it('es determinista (misma entrada, mismo plan)', () => {
    const strip = (bs: PlanBlock[]) => bs.map(({ id: _id, ...x }) => x);
    const i = input('freelancer');
    const a = generateWeekPlan(i);
    const b = generateWeekPlan(i);
    expect(strip(a.blocks)).toEqual(strip(b.blocks));
  });

  it('respeta el límite de fin de trabajo y notBefore', () => {
    const date = '2026-12-08';
    const limits = [{ id: 'l1', date, kind: 'focusEnd' as const, time: '15:00' }];
    const i = input('freelancer', { limits, tasks: [task('a', { durationMin: 120 })] });
    const r = generateWeekPlan(i);
    const focus = r.blocks.filter((b) => b.date === date && b.source === 'task');
    focus.forEach((b) => expect(toMin(b.start) + blockSpan(b)).toBeLessThanOrEqual(900));
    const nb = generateWeekPlan(input('freelancer', {
      tasks: [task('b', { notBefore: '2026-12-10' })] }));
    const placed = nb.blocks.filter((b) => b.source === 'task');
    expect(placed.length).toBeGreaterThan(0);
    placed.forEach((b) => expect(b.date >= '2026-12-10').toBe(true));
  });
});

describe('comida cambiada un día', () => {
  it('mueve solo esa comida ese día', () => {
    const i = input('employee');
    const meal = i.profile.meals[i.profile.meals.length - 1];
    const lim = [{ id: 'm', date: '2026-12-08', kind: 'mealAt' as const, time: '22:00',
      meal: meal.name }];
    const r = generateWeekPlan({ ...i, limits: lim });
    const at = (d: string) => r.blocks.find((b) => b.source === 'meal' && b.refId === meal.name
      && b.date === d)?.start;
    expect(at('2026-12-08')).toBe('22:00');
    expect(at('2026-12-09')).not.toBe('22:00');
  });
});

describe('día laboral típico', () => {
  it('solo planifica antes de salir y después de comer en casa, sin pisar nada', () => {
    const base = input('custom');
    const goal = (id: string, title: string, min: number, n: number) => ({ id, title,
      categoryId: 'cat_project', minutesPerSession: min, sessionsPerWeek: n,
      preferredWindow: 'any' as const, essential: false, protected: false, active: true });
    const i = {
      ...base,
      profile: { ...base.profile, wakeTime: '06:00', sleepTime: '23:00', restDays: [5, 6],
        meals: [{ name: 'Desayuno', start: '06:30', durationMin: 30 },
          { name: 'Comida', start: '15:30', durationMin: 45 },
          { name: 'Cena', start: '21:00', durationMin: 45 }] },
      fixed: [{ id: 'job', title: 'Trabajo', categoryId: 'cat_work', days: [0, 1, 2, 3, 4],
        start: '09:30', end: '15:00', commuteMin: 30 }],
      goals: [goal('en', 'Inglés', 60, 3), goal('gym', 'Entrenar', 60, 3),
        goal('pj', 'Proyecto', 90, 3)],
    };
    const r = generateWeekPlan(i);
    expect(r.status).toBe('ok');
    const all = r.blocks;
    for (const date of new Set(all.map((b) => b.date))) {
      const day = all.filter((b) => b.date === date).map(iv).sort((a, b) => a[0] - b[0]);
      day.forEach(([s], k) => { if (k) expect(s).toBeGreaterThanOrEqual(day[k - 1][1]); });
    }
    const wd = planned(all).filter((b) => ['2026-12-07', '2026-12-08'].includes(b.date));
    wd.forEach((b) => {
      const [s, e] = iv(b);
      expect(e <= toMin('09:00') || s >= toMin('16:15')).toBe(true);
    });
    for (const g of ['en', 'gym', 'pj']) {
      const days = new Set(planned(all).filter((b) => b.refId === g).map((b) => b.date));
      expect(days.size).toBe(3);
    }
  });
});
