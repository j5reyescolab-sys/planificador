import { buildFromPreset } from './applyPreset';
import { defaultCategories, defaultProfile } from './defaults';
import { generateWeekPlan } from './engine';
import type { EngineInput } from './engine';
import { blockSpan, toMin } from './time';
import type { CalendarEvent, PlanBlock, Task } from './types';
import { buildProposal, diffPlans, isKept } from './replan';
import { reorgSignals } from './reorgSignals';

const MON = '2026-12-07';
const WED = { date: '2026-12-09', minute: 9 * 60 };
const cats = defaultCategories();

function setup(now = WED, tasks: Task[] = []) {
  const b = buildFromPreset(defaultProfile(), 'employee');
  const base: Omit<EngineInput, 'keep'> = {
    ...b, tasks, events: [], categories: cats, weekStart: MON, now,
  };
  const current = generateWeekPlan({ ...base, keep: [] }).blocks;
  const ctx = { goals: b.goals, tasks, fixed: b.fixed, events: [], categories: cats };
  return { base, current, ctx, goals: b.goals };
}
const ev = (date: string, start: string, end: string): CalendarEvent =>
  ({ id: 'ev1', title: 'Médico', categoryId: 'cat_health', date, start, end });
const work = (bs: PlanBlock[]) => bs.filter((b) => b.source === 'goal' || b.source === 'task');
const iv = (b: PlanBlock): [number, number] => [toMin(b.start), toMin(b.start) + blockSpan(b)];

describe('reorganización', () => {
  it('sin cambios en el mundo → propuesta vacía (el plan es estable)', () => {
    const s = setup();
    const r = buildProposal(s.base, s.current, { reason: 'x', origin: 'user' }, s.ctx);
    expect(r.ok && r.proposal.changes).toEqual([]);
  });

  it('un compromiso inesperado desplaza lo afectado y nada queda solapado', () => {
    const s = setup();
    const target = work(s.current).find((b) => b.date === '2026-12-10')!;
    const e = ev('2026-12-10', target.start, target.end);
    const r = buildProposal(s.base, s.current,
      { reason: 'Médico', origin: 'user', addEvents: [e] }, s.ctx);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.proposal.addEvents).toEqual([e]);
    expect(r.proposal.changes.some((c) => c.type === 'move' && c.from.start === target.start))
      .toBe(true);
    const day = r.proposal.blocks.filter((b) => b.date === '2026-12-10').map(iv)
      .sort((a, b) => a[0] - b[0]);
    day.forEach(([s0], k) => { if (k) expect(s0).toBeGreaterThanOrEqual(day[k - 1][1]); });
  });

  it('un bloque fijado por el usuario que choca con el compromiso también se recoloca', () => {
    const s = setup();
    const t = work(s.current).find((b) => b.date === '2026-12-11')!;
    const locked = s.current.map((b) => (b.id === t.id ? { ...b, locked: true } : b));
    const r = buildProposal(s.base, locked,
      { reason: 'x', origin: 'user', addEvents: [ev(t.date, t.start, t.end)] }, s.ctx);
    expect(r.ok && r.proposal.removed.some((b) => b.id === t.id)).toBe(true);
  });

  it('lo ya hecho, saltado o empezado no se toca', () => {
    const s = setup();
    const w = work(s.current);
    expect(isKept({ ...w[0], status: 'done' }, WED)).toBe(true);
    expect(isKept({ ...w[0], date: '2026-12-08' }, WED)).toBe(true);
    expect(isKept({ ...w[0], date: '2026-12-10', locked: false }, WED)).toBe(false);
  });

  it('una sesión saltada se recupera: aparece como "añadir" en otro día', () => {
    const s = setup();
    const sport = s.goals.find((g) => g.title === 'Entrenar')!;
    const t = work(s.current).find((b) => b.refId === sport.id && b.date >= '2026-12-10')!;
    const skipped = s.current.map((b) => (b.id === t.id
      ? { ...b, status: 'skipped' as const, locked: true } : b));
    const r = buildProposal(s.base, skipped, { reason: 'Recuperar', origin: 'engine' }, s.ctx);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    // Sigue habiendo 3 sesiones por hacer, ninguna el día saltado.
    const after = r.proposal.blocks.filter((b) => b.refId === sport.id);
    expect(after).toHaveLength(3);
    expect(after.some((b) => b.date === t.date)).toBe(false);
    expect(r.proposal.changes.length).toBeGreaterThan(0);
  });

  it('cancelar un compromiso libera su hueco y el motor lo aprovecha', () => {
    const task: Task = { id: 't', title: 'Informe', categoryId: 'cat_work', durationMin: 120,
      priority: 1, status: 'pending', splittable: false, createdAt: '2026-12-01',
      deadline: '2026-12-09' };
    const base = setup(WED, []);
    const e = ev('2026-12-09', '17:00', '23:00');
    const withEvent = { ...base.base, events: [e] };
    const plan = generateWeekPlan({ ...withEvent, tasks: [task], keep: [] });
    expect(plan.unplaced.map((u) => u.refId)).toContain('t'); // hoy no cabe por el compromiso
    const r = buildProposal({ ...withEvent, tasks: [task] }, plan.blocks,
      { reason: 'Cancelado', origin: 'user', removeEventIds: ['ev1'] },
      { ...base.ctx, tasks: [task], events: [e] });
    expect(r.ok && r.proposal.changes.some((c) => c.type === 'add' && c.title === 'Informe'))
      .toBe(true);
  });

  it('si ni lo imprescindible cabe, recorta igualmente y lo explica', () => {
    const s = setup();
    const big = { ...s.base, goals: [...s.base.goals,
      { ...s.base.goals[0], id: 'x', title: 'Enorme', minutesPerSession: 480, sessionsPerWeek: 7,
        essential: true, protected: false }] };
    const r = buildProposal(big, s.current, { reason: 'x', origin: 'user' }, s.ctx);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.proposal.warnings.some((w) => w.includes('«Enorme»'))).toBe(true);
  });
});

describe('diffPlans', () => {
  const b = (id: string, date: string, start: string, end: string, ref = 'a'): PlanBlock =>
    ({ id, date, start, end, source: 'goal', refId: ref, locked: false, status: 'planned' });
  const label = () => 'X';
  it('igual → nada; distinto día → mover; sobran/faltan → quitar/añadir', () => {
    expect(diffPlans([b('1', '2026-12-10', '10:00', '11:00')],
      [b('2', '2026-12-10', '10:00', '11:00')], label)).toEqual([]);
    expect(diffPlans([b('1', '2026-12-10', '10:00', '11:00')],
      [b('2', '2026-12-11', '12:00', '13:00')], label)).toMatchObject([{ type: 'move' }]);
    const c = diffPlans(
      [b('1', '2026-12-10', '10:00', '11:00'), b('3', '2026-12-12', '09:00', '10:00')],
      [b('2', '2026-12-10', '11:00', '12:00')], label);
    expect(c.map((x) => x.type).sort()).toEqual(['move', 'remove']);
  });
});

describe('señales para reorganizar', () => {
  it('detecta sesiones no hechas, tareas vencidas y días sobrecargados', () => {
    const s = setup();
    const w = work(s.current);
    const blocks = w.map((b, i) => (i === 0 ? { ...b, status: 'skipped' as const } : b));
    const overdue: Task = { id: 'o', title: 'x', categoryId: 'cat_work', durationMin: 30,
      priority: 2, status: 'pending', splittable: true, createdAt: 'x', deadline: '2026-12-01' };
    const sig = reorgSignals(blocks, [overdue], s.base.profile, s.base.fixed, '2026-12-09');
    expect(sig).toMatchObject({ missed: 1, overdue: 1, any: true });
    expect(reorgSignals([], [], s.base.profile, s.base.fixed, '2026-12-09').any).toBe(false);
  });
});
