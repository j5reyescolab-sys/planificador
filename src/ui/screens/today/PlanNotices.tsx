import type { PlanResult } from '../../../domain/engine';

/** Avisos del motor: plan imposible (con propuestas), tareas sin hueco y fechas vencidas. */
export function PlanNotices({ result }: { result: PlanResult | null }) {
  if (!result) return null;
  const items = [...result.warnings, ...result.unplaced.map((u) => `«${u.title}»: ${u.reason}.`)];
  if (result.status === 'ok' && items.length === 0) return null;
  const tone = result.status === 'infeasible'
    ? 'bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100'
    : 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100';
  return (
    <div className={`mb-5 space-y-1 rounded-xl p-3 text-sm ${tone}`}>
      {result.status === 'infeasible' && (
        <p className="font-medium">
          No he creado el plan: con tus objetivos y horarios no cabe todo. Te propongo:
        </p>
      )}
      {items.map((t) => <p key={t}>{t}</p>)}
      {result.suggestions.length > 0 && (
        <ul className="list-disc pl-5 text-xs">
          {result.suggestions.map((s) => <li key={s}>{s}</li>)}
        </ul>
      )}
      <p className="text-xs opacity-70">
        Ajusta tus objetivos en Perfil o aplica la propuesta y vuelve a planificar.
      </p>
    </div>
  );
}
