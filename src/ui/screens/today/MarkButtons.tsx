import type { PlanBlock } from '../../../domain/types';

/** ✓ verde = lo hice · ✗ rojo = no lo hice. Pulsar otra vez lo deja sin responder. */
export function MarkButtons({ b, label, onMark }: {
  b: PlanBlock; label: string; onMark: (b: PlanBlock, s: PlanBlock['status']) => void;
}) {
  const btn = (on: boolean, color: string) => `h-7 w-7 rounded-full border text-sm font-bold
    transition ${on ? `${color} border-transparent text-white`
      : 'border-stone-300 text-stone-400'}`;
  const toggle = (s: 'done' | 'skipped') => onMark(b, b.status === s ? 'planned' : s);
  return (
    <span className="flex gap-1">
      <button type="button" className={btn(b.status === 'done', 'bg-green-600')}
        aria-label={`Hecho: ${label}`} aria-pressed={b.status === 'done'}
        onClick={() => toggle('done')}>✓</button>
      <button type="button" className={btn(b.status === 'skipped', 'bg-red-600')}
        aria-label={`No hecho: ${label}`} aria-pressed={b.status === 'skipped'}
        onClick={() => toggle('skipped')}>✗</button>
    </span>
  );
}
