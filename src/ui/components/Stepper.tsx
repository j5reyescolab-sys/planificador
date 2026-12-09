export function Stepper({ value, min, max, step, format, onChange, label }: {
  value: number; min: number; max: number; step: number; label: string;
  format: (v: number) => string; onChange: (v: number) => void;
}) {
  const btn = 'h-7 w-7 rounded-md bg-stone-100 text-sm disabled:opacity-30 dark:bg-stone-800';
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={label}>
      <button type="button" className={btn} disabled={value <= min}
        aria-label={`Menos ${label}`} onClick={() => onChange(Math.max(min, value - step))}>
        −
      </button>
      <span className="min-w-14 text-center text-xs tabular-nums">{format(value)}</span>
      <button type="button" className={btn} disabled={value >= max}
        aria-label={`Más ${label}`} onClick={() => onChange(Math.min(max, value + step))}>
        +
      </button>
    </span>
  );
}
