import type { DayCapacity } from '../availability';
import { checkFeasibility, goalWeeklyMin, type Feasibility } from '../feasibility';
import { formatHours, toMin } from '../time';
import type { Goal, PlanBlock, Task, UserProfile } from '../types';
import { buildDays } from './grid';
import { goalJob, taskJob } from './jobs';
import { placeJob, type Ctx } from './place';
import type { EngineInput, Job, PlanResult, Unplaced } from './types';

export type { EngineInput, PlanResult, Unplaced } from './types';

interface Entry { job: Job; goal?: Goal; task?: Task }

/** Propuestas concretas cuando los objetivos no caben. */
function suggest(f: Feasibility, goals: Goal[], p: UserProfile): string[] {
  const out: string[] = [];
  if (f.balance < 0) {
    let deficit = -f.balance;
    const flex = goals.filter((g) => !g.essential && !g.protected)
      .sort((a, b) => goalWeeklyMin(b) - goalWeeklyMin(a));
    for (const g of flex) {
      if (deficit <= 0) break;
      const per = g.minutesPerSession + p.breakMin;
      const n = Math.min(Math.ceil(deficit / per), g.sessionsPerWeek);
      out.push(`Quita ${n} día${n > 1 ? 's' : ''} de «${g.title}» (de ${g.sessionsPerWeek} a `
        + `${g.sessionsPerWeek - n}) y recuperas ${formatHours(n * per)}.`);
      deficit -= n * per;
    }
    if (deficit > 0) {
      out.push(`Aun así faltarían ${formatHours(deficit)}: revisa tus horarios fijos o reduce `
        + `el margen para imprevistos (ahora ${p.slackPercent} %).`);
    }
  }
  if (f.focusBalance < 0) {
    out.push(`Trabajo, estudio y proyectos piden ${formatHours(f.focusDemand)} y caben `
      + `${formatHours(f.focusUsable)} fuera de tus días de descanso: reduce horas o `
      + 'cambia un día de descanso.');
  }
  for (const i of f.issues) {
    const g = goals.find((x) => x.id === i.goalId);
    if (g) out.push(`«${g.title}» solo cabe entera en ${i.daysThatFit} días: acórtala.`);
  }
  return out;
}

/** Quita los descansos que no separan dos actividades: ese tiempo queda libre. */
function pruneBreaks(blocks: PlanBlock[], keep: PlanBlock[]): PlanBlock[] {
  const starts = new Set([...blocks, ...keep].filter((b) => b.source !== 'break')
    .map((b) => `${b.date}|${b.start}`));
  return blocks.filter((b) => b.source !== 'break' || starts.has(`${b.date}|${b.end}`));
}

/**
 * Genera el plan de la semana desde "ahora": comprueba viabilidad, reserva margen y
 * descansos, y coloca por fases de más rígido a más flexible. Es determinista.
 */
export function generateWeekPlan(input: EngineInput): PlanResult {
  const { profile, goals, tasks, categories, keep, now } = input;
  const days = buildDays(input);
  const caps: DayCapacity[] = days.map((d) => ({
    weekday: d.weekday, awake: d.window[1] - d.window[0], fixed: 0, commute: 0, meals: 0,
    free: d.free, isRestDay: d.isRest,
  }));

  const goalDates = new Map<string, Set<string>>();
  for (const b of keep.filter((x) => x.source === 'goal' && x.refId)) {
    goalDates.set(b.refId!, (goalDates.get(b.refId!) ?? new Set()).add(b.date));
  }
  // Solo las sesiones hechas cuentan para la cuota: una saltada hay que recuperarla.
  const doneDates = new Map<string, Set<string>>();
  for (const b of keep.filter((x) => x.source === 'goal' && x.refId
    && (x.status === 'done' || x.status === 'partial'))) {
    doneDates.set(b.refId!, (doneDates.get(b.refId!) ?? new Set()).add(b.date));
  }
  // A mitad de semana solo se pide la parte proporcional de la cuota semanal.
  const remaining = goals.filter((g) => g.active).map((g) => {
    const done = doneDates.get(g.id)?.size ?? 0;
    const scaled = Math.ceil((g.sessionsPerWeek * days.length) / 7);
    const left = Math.min(g.sessionsPerWeek - done, scaled, days.length);
    return { ...g, sessionsPerWeek: Math.max(0, left) };
  }).filter((g) => g.sessionsPerWeek > 0);

  const feasibility = checkFeasibility(profile, caps, remaining, categories);
  const base = { unplaced: [], warnings: [], feasibility };
  if (!feasibility.ok) {
    const suggestions = suggest(feasibility, remaining, profile);
    return { ...base, status: 'infeasible', blocks: [], suggestions };
  }

  const open = tasks.filter((t) => t.status !== 'done');
  const byDeadline = (a: Task, b: Task) =>
    (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999');
  const tasksOf = (n: number): Entry[] => open.filter((t) => t.priority === n).sort(byDeadline)
    .map((task) => ({ task, job: taskJob(task, profile, categories, days) }));
  const sessions = (gs: Goal[]): Entry[] => gs.flatMap((goal) =>
    Array.from({ length: goal.sessionsPerWeek }, () =>
      ({ goal, job: goalJob(goal, profile, categories, days) })));
  // Primero lo más restringido (no va en días de descanso), luego las sesiones más largas
  // (necesitan un hueco continuo mayor).
  const focusFirst = (g: Goal) => (goalJob(g, profile, categories, days).restOk ? 1 : 0);
  const sorted = [...remaining].sort((a, b) => focusFirst(a) - focusFirst(b)
    || b.minutesPerSession - a.minutesPerSession || goalWeeklyMin(b) - goalWeeklyMin(a));
  const strong = sorted.filter((g) => g.essential || g.protected);
  const order: Entry[] = [
    ...sessions(strong), ...tasksOf(1), ...tasksOf(2),
    ...sessions(sorted.filter((g) => !strong.includes(g))), ...tasksOf(3), ...tasksOf(4),
  ];

  const ctx: Ctx = { profile, goalDates };
  const unplaced: Unplaced[] = [];
  const warnings: string[] = [];
  for (const t of open) {
    if (t.deadline && t.deadline < now.date) {
      warnings.push(`«${t.title}» está vencida (${t.deadline}).`);
    }
  }
  for (const { job, goal, task } of order) {
    if (placeJob(days, job, ctx)) continue;
    // Último recurso: usar hasta la mitad del margen de imprevistos (nunca en prioridad 4).
    if (!job.lowPriority && !job.relaxedCap && placeJob(days, { ...job, relaxedCap: true }, ctx)) {
      continue;
    }
    const late = job.maxIdx < days.length - 1;
    unplaced.push({
      kind: job.kind, refId: job.refId, title: job.title,
      missingMin: goal ? goal.minutesPerSession : task!.durationMin,
      reason: goal ? 'No cabe en los días libres' : late
        ? 'No hay hueco antes de su fecha límite' : 'No hay hueco esta semana',
    });
  }
  const suggestions = unplaced.map((u) => u.kind === 'task'
    ? `Pasa «${u.title}» a la semana que viene o libera ${formatHours(u.missingMin)} antes.`
    : `Esta semana no cabe una sesión de «${u.title}»: redúcela o muévela a otro día.`);

  const all = days.flatMap((d) => d.blocks);
  const blocks = pruneBreaks(all, keep).sort((a, b) =>
    a.date.localeCompare(b.date) || toMin(a.start) - toMin(b.start));
  return { status: 'ok', blocks, unplaced, warnings, suggestions, feasibility };
}
