import { fromISO } from '../../../domain/time';

interface Week { weekStart: string; done: number; missed: number; pending: number;
  upcoming: number; target: number }

export const GREEN = '#16a34a';
export const RED = '#dc2626';

/** Barras apiladas por semana: ✓ hechas (verde), ✗ falladas (rojo), sin confirmar (gris). */
export function WeekChart({ weeks }: { weeks: Week[] }) {
  const W = 320;
  const H = 150;
  const top = 12;
  const base = H - 24;
  const max = Math.max(1, ...weeks.map((w) => Math.max(w.target, w.done + w.missed + w.pending
    + w.upcoming)));
  const slot = W / weeks.length;
  const bw = Math.min(28, slot * 0.6);
  const y = (v: number) => (v / max) * (base - top);
  const last = weeks[weeks.length - 1];
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
        aria-label={`Sesiones por semana. Esta semana: ${last.done} hechas, ${last.missed} no `
          + `hechas, ${last.pending} sin confirmar, de ${last.target} objetivo.`}>
        <line x1={0} x2={W} y1={base} y2={base} stroke="currentColor" opacity={0.15} />
        {weeks.map((w, i) => {
          const x = i * slot + (slot - bw) / 2;
          let acc = 0;
          const seg = (n: number, fill: string, key: string, dashed = false) => {
            const h = y(n);
            const rect = n > 0 && (
              <rect key={key} x={x} y={base - acc - h} width={bw} height={h} rx={3}
                fill={dashed ? 'none' : fill} stroke={dashed ? fill : 'none'}
                strokeDasharray={dashed ? '3 2' : undefined} />
            );
            acc += h;
            return rect;
          };
          const label = fromISO(w.weekStart).toLocaleDateString('es-ES',
            { day: 'numeric', month: 'short' });
          return (
            <g key={w.weekStart}>
              {seg(w.done, GREEN, 'd')}
              {seg(w.missed, RED, 'm')}
              {seg(w.pending, '#a8a29e', 'p')}
              {seg(w.upcoming, '#a8a29e', 'u', true)}
              <line x1={x - 2} x2={x + bw + 2} y1={base - y(w.target)} y2={base - y(w.target)}
                stroke="currentColor" strokeWidth={1.5} opacity={0.5} />
              {w.done > 0 && (
                <text x={x + bw / 2} y={base - y(w.done) / 2 + 3} textAnchor="middle"
                  fontSize={9} fill="#fff" fontWeight={700}>{w.done}</text>
              )}
              <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize={8}
                fill="currentColor" opacity={0.6}>{label}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-stone-500">
        <span><i className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: GREEN }} />
          ✓ Hechas</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: RED }} />
          ✗ No hechas</span>
        <span>
          <i className="mr-1 inline-block h-2 w-2 rounded-sm bg-stone-400" />Sin confirmar
        </span>
        <span>— Meta de la semana</span>
      </figcaption>
    </figure>
  );
}
