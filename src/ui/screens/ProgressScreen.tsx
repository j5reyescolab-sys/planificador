import { useEffect, useMemo } from 'react';
import { useProfile } from '../../state/useProfile';
import { usePlan } from '../../state/usePlan';
import {
  constancy, goalHistory, goalWeek, overallHistory, weekStreak, type Mark,
} from '../../domain/progress';
import { addDaysISO, fromISO, toISO, weekStartISO } from '../../domain/time';
import { monthlyEvolution, rewards } from '../../domain/stats';
import { HoursByCategory } from './progress/HoursByCategory';
import { MonthChart } from './progress/MonthChart';
import { Rewards } from './progress/Rewards';
import { GoalCard } from './progress/GoalCard';
import { WeekChart } from './progress/WeekChart';

const WEEKS = 8;
const HISTORY_WEEKS = 26; // ~6 meses para la evolución mensual

export function ProgressScreen() {
  const { goals, categories } = useProfile();
  const { blocks, tasks, loadRange, setStatus } = usePlan();
  const d = new Date();
  const now = { date: toISO(d), minute: d.getHours() * 60 + d.getMinutes() };
  const current = weekStartISO(fromISO(now.date));
  const from = addDaysISO(current, -7 * (HISTORY_WEEKS - 1));
  useEffect(() => { void loadRange(from, addDaysISO(current, 6)); }, [from, current, loadRange]);

  const active = goals.filter((g) => g.active);
  const rows = useMemo(() => active.map((goal) => {
    const history = goalHistory(goal, blocks, WEEKS, now);
    return { goal, week: goalWeek(goal, blocks, current, now), history,
      streak: weekStreak(history, now) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [blocks, goals]);
  const all = overallHistory(goals, blocks, WEEKS, now);
  const firstUsed = Math.min(all.findIndex((w) => w.target > 0), all.length - 1);
  const overall = all.slice(Math.max(0, firstUsed));
  const week = overall[overall.length - 1];
  const rate = constancy(rows.flatMap((r) => r.history));
  const unanswered = overall.reduce((a, w) => a + w.pending, 0);

  const months = monthlyEvolution(blocks, tasks, 6, now.date);
  const doneTasks = tasks.filter((t) => t.status === 'done').length;
  const tap = async (goalId: string, dayIndex: number, mark: Mark) => {
    const date = addDaysISO(current, dayIndex);
    const next = mark === 'done' ? 'skipped' : mark === 'missed' ? 'planned' : 'done';
    for (const b of blocks.filter((x) => x.source === 'goal' && x.refId === goalId
      && x.date === date)) await setStatus(b.id, next);
  };

  if (active.length === 0) {
    return (
      <p className="text-sm text-stone-500">
        Añade objetivos en Perfil para seguir tu progreso.
      </p>
    );
  }
  const tile = 'rounded-2xl border border-stone-200 bg-white p-3 dark:border-stone-800 '
    + 'dark:bg-stone-900/60';
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Progreso</h1>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className={tile}>
          <div className="text-xl font-semibold text-green-600">{week.done}</div>
          <div className="text-[11px] text-stone-500">✓ hechas esta semana</div>
        </div>
        <div className={tile}>
          <div className="text-xl font-semibold text-red-600">{week.missed}</div>
          <div className="text-[11px] text-stone-500">✗ no hechas</div>
        </div>
        <div className={tile}>
          <div className="text-xl font-semibold">{rate === null ? '–' : `${rate} %`}</div>
          <div className="text-[11px] text-stone-500">constancia</div>
        </div>
      </div>
      <section className={tile}>
        <h2 className="mb-2 text-sm font-semibold">Sesiones por semana</h2>
        <WeekChart weeks={overall} />
      </section>
      <HoursByCategory blocks={blocks} cats={categories} today={now.date} />
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className={tile}>
          <div className="text-xl font-semibold">{doneTasks}</div>
          <div className="text-[11px] text-stone-500">tareas completadas</div>
        </div>
        <div className={tile}>
          <div className="text-xl font-semibold">{tasks.length - doneTasks}</div>
          <div className="text-[11px] text-stone-500">tareas pendientes</div>
        </div>
      </div>
      <MonthChart months={months} />
      <Rewards items={rewards(goals, blocks, tasks, now)} />
      {unanswered > 0 && (
        <p className="rounded-xl bg-stone-100 p-3 text-xs text-stone-600 dark:bg-stone-800
          dark:text-stone-300">
          Tienes {unanswered} sesión{unanswered > 1 ? 'es' : ''} pasada{unanswered > 1 ? 's' : ''}
          {' '}sin confirmar (marcadas con ?). Tócalas para poner ✓ o ✗.
        </p>
      )}
      <div className="space-y-3">
        {rows.map((r) => (
          <GoalCard key={r.goal.id} {...r}
            category={categories.find((c) => c.id === r.goal.categoryId)}
            onTap={(i, m) => void tap(r.goal.id, i, m)} />
        ))}
      </div>
      <p className="text-xs text-stone-500">
        La constancia cuenta solo lo que has confirmado: hechas ÷ (hechas + no hechas).
        Una racha son semanas seguidas cumpliendo la meta de ese objetivo.
      </p>
    </div>
  );
}
