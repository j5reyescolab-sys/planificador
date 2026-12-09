import type { Feasibility } from '../../domain/feasibility';
import { formatHours } from '../../domain/time';
import type { Goal } from '../../domain/types';

/** Avisa si los objetivos no caben y propone qué ajustar. Nunca acepta un plan imposible. */
export function FeasibilityBanner({ f, goals }: { f: Feasibility; goals: Goal[] }) {
  const pct = f.usable ? Math.min(100, Math.round((f.demand / f.usable) * 100)) : 100;
  const base = 'rounded-xl p-3 text-sm';
  if (f.ok) {
    return (
      <div className={`${base} bg-emerald-50 text-emerald-900 dark:bg-emerald-950
        dark:text-emerald-100`}>
        Tus objetivos ocupan {formatHours(f.demand)} de {formatHours(f.usable)} disponibles
        ({pct} %). Te quedan {formatHours(f.balance)} libres de verdad.
        <div className="mt-2 h-1.5 rounded-full bg-emerald-200 dark:bg-emerald-900">
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }
  const nameOf = (id: string) => goals.find((g) => g.id === id)?.title ?? '';
  const flexible = goals.filter((g) => g.active && !g.essential && !g.protected);
  return (
    <div className={`${base} bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100`}>
      {f.balance < 0 && (
        <p>Te faltan <b>{formatHours(-f.balance)}</b> a la semana: tus objetivos piden
          {' '}{formatHours(f.demand)} y tienes {formatHours(f.usable)} (tras el margen para
          imprevistos y los descansos).</p>
      )}
      {f.focusBalance < 0 && (
        <p>Trabajo, estudio y proyectos piden {formatHours(f.focusDemand)} <b>a la semana</b> y
          {' '}solo tienes {formatHours(f.focusUsable)} semanales libres para ellos (sin contar tus
          horarios fijos, comidas, sueño, margen para imprevistos y días de descanso). Te faltan
          {' '}<b>{formatHours(-f.focusBalance)}</b>: reduce días u horas de esos objetivos.</p>
      )}
      {f.issues.map((i) => (
        <p key={i.goalId}>«{nameOf(i.goalId)}» solo cabe entero en {i.daysThatFit} días.
          Acorta la sesión o reduce los días.</p>
      ))}
      {flexible.length > 0 && f.balance < 0 && (
        <p className="mt-1 text-xs">Puedes reducir: {flexible.map((g) => g.title).join(', ')}.
        </p>
      )}
    </div>
  );
}
