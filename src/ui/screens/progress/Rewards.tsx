import type { Reward } from '../../../domain/stats';

/** Premios a la constancia: se ven bloqueados con su avance hasta que se consiguen. */
export function Rewards({ items }: { items: Reward[] }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800
      dark:bg-stone-900/60">
      <h2 className="mb-1 text-sm font-semibold">
        Premios · {items.filter((r) => r.earned).length}/{items.length}
      </h2>
      <p className="mb-3 text-[11px] text-stone-500">
        Premian la constancia, no el exceso: hacer más horas no da puntos.
      </p>
      <ul className="grid grid-cols-2 gap-2">
        {items.map((r) => (
          <li key={r.id} aria-label={`${r.title}${r.earned ? ' (conseguido)' : ''}`}
            className={`rounded-xl border p-2 text-xs ${r.earned
              ? 'border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950'
              : 'border-stone-200 opacity-70 dark:border-stone-700'}`}>
            <div className={`text-xl ${r.earned ? '' : 'grayscale'}`}>{r.icon}</div>
            <div className="font-medium">{r.title}</div>
            <div className="text-[11px] text-stone-500">{r.hint}</div>
            {!r.earned && (
              <div className="mt-1 h-1 rounded-full bg-stone-200 dark:bg-stone-700">
                <div className="h-1 rounded-full bg-amber-500"
                  style={{ width: `${r.progress * 100}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
