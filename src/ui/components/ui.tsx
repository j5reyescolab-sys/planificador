import type { ReactNode } from 'react';
import { WEEKDAYS } from '../../domain/time';

export function Section({ title, hint, children }:
  { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="mb-5 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm
      dark:border-stone-800 dark:bg-stone-900/60">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-stone-500">{hint}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span className="text-stone-600 dark:text-stone-300">{label}</span>{children}
    </label>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: {
  value: T; options: Array<[T, string]>; onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-lg bg-stone-100 p-0.5 dark:bg-stone-800">
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)}
          className={`rounded-md px-2.5 py-1 text-xs transition ${v === value
            ? 'bg-white shadow-sm dark:bg-stone-700' : 'text-stone-500'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function DayPicker({ value, onChange }:
  { value: number[]; onChange: (v: number[]) => void }) {
  const toggle = (d: number) =>
    onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort());
  return (
    <div className="flex gap-1">
      {WEEKDAYS.map((w, d) => (
        <button key={w} type="button" onClick={() => toggle(d)}
          className={`h-8 w-9 rounded-lg text-xs transition ${value.includes(d)
            ? 'bg-stone-800 text-white dark:bg-stone-200 dark:text-stone-900'
            : 'bg-stone-100 text-stone-500 dark:bg-stone-800'}`}>
          {w}
        </button>
      ))}
    </div>
  );
}

export function Button({ children, onClick, variant = 'primary', type = 'button' }: {
  children: ReactNode; onClick?: () => void; variant?: 'primary' | 'ghost' | 'danger';
  type?: 'button' | 'submit';
}) {
  const styles = {
    primary: 'bg-stone-800 text-white hover:bg-stone-700 dark:bg-stone-200 dark:text-stone-900',
    ghost: 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800',
    danger: 'text-red-600 hover:bg-red-50 dark:hover:bg-red-950',
  }[variant];
  return (
    <button type={type} onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${styles}`}>
      {children}
    </button>
  );
}
