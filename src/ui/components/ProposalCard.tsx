import { fromISO } from '../../domain/time';
import type { Change, Proposal } from '../../domain/proposal';
import { Button } from './ui';

const day = (date: string) => fromISO(date).toLocaleDateString('es-ES',
  { weekday: 'short', day: 'numeric' });
const when = (s: { date: string; start: string; end: string }) =>
  `${day(s.date)} ${s.start}–${s.end}`;

function Row({ c }: { c: Change }) {
  const icon = { move: '↔', add: '＋', remove: '－' }[c.type];
  const tone = { move: 'text-sky-600', add: 'text-green-600', remove: 'text-red-600' }[c.type];
  return (
    <li className="flex gap-2 text-sm">
      <span className={`w-4 text-center font-bold ${tone}`}>{icon}</span>
      <span className="flex-1">
        <b className="font-medium">{c.title}</b>{' '}
        <span className="text-stone-500">
          {c.type === 'move' && <>{when(c.from)} → <b>{when(c.to)}</b></>}
          {c.type === 'add' && <>se añade <b>{when(c.to)}</b></>}
          {c.type === 'remove' && <>se quita ({when(c.from)})</>}
        </span>
      </span>
    </li>
  );
}

/** Antes → después de una reorganización. El usuario decide: aceptar o rechazar. */
export function ProposalCard({ p, onAccept, onReject }: {
  p: Proposal; onAccept: () => void; onReject: () => void;
}) {
  const only = !p.changes.length;
  return (
    <section role="region" aria-label="Propuesta de cambios"
      className="mb-5 rounded-2xl border-2 border-sky-300 bg-sky-50 p-4 dark:border-sky-700
        dark:bg-sky-950">
      <div className="text-[11px] font-semibold uppercase text-sky-700 dark:text-sky-300">
        Propuesta · no se aplica hasta que aceptes
      </div>
      <h2 className="mb-2 font-semibold">{p.reason}</h2>
      {p.addEvents.map((e) => (
        <p key={e.id} className="mb-1 text-sm">
          📌 Se añade <b>{e.title}</b> ({day(e.date)} {e.start}–{e.end})
        </p>
      ))}
      {p.addLimits.map((l) => (
        <p key={l.id} className="mb-1 text-sm">
          {l.kind === 'mealAt' ? `🍽️ ${l.meal}: ${day(l.date)} a las ${l.time}`
            : `⏱ ${day(l.date)}: terminar de trabajar antes de las ${l.time}`}
        </p>
      ))}
      {p.removeEventIds.length > 0 && (
        <p className="mb-1 text-sm">🗑️ Se cancela el compromiso.</p>
      )}
      {only ? (
        <p className="mb-2 text-sm text-stone-600 dark:text-stone-300">
          El resto de tu plan no cambia.
        </p>
      ) : (
        <ul className="mb-3 mt-2 space-y-1.5">
          {p.changes.map((c, i) => <Row key={i} c={c} />)}
        </ul>
      )}
      {[...p.unplaced, ...p.warnings].map((t) => (
        <p key={t} className="mb-1 text-xs text-amber-800 dark:text-amber-200">⚠ {t}</p>
      ))}
      <div className="mt-3 flex gap-2">
        <Button onClick={onAccept}>Aceptar</Button>
        <Button variant="ghost" onClick={onReject}>Rechazar</Button>
      </div>
    </section>
  );
}
