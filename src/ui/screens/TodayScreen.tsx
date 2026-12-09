import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProfile } from '../../state/useProfile';
import { usePlan } from '../../state/usePlan';
import { weekCapacity } from '../../domain/availability';
import { blockSpan, formatHours, toISO, toMin } from '../../domain/time';
import { Button } from '../components/ui';
import { PlanTimeline } from './today/PlanTimeline';
import { PlanNotices } from './today/PlanNotices';
import { ReorgPanel } from './today/ReorgPanel';
import { PendingProposal } from '../components/PendingProposal';
import { useProposals } from '../../state/useProposals';

export function TodayScreen() {
  const { profile, fixed, goals, categories } = useProfile();
  const { blocks, tasks, events, last, load, generate, setStatus } = usePlan();
  const [busy, setBusy] = useState(false);
  const auto = useRef(false);
  const propose = useProposals((s) => s.propose);

  const run = async () => { setBusy(true); await generate(); setBusy(false); };
  useEffect(() => {
    void load().then(() => {
      const planned = usePlan.getState().blocks;
      const empty = !planned.some((b) => b.source === 'goal' || b.source === 'task');
      if (empty && goals.length && !auto.current) { auto.current = true; void run(); }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!profile) return null;

  const today = toISO(new Date());
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const mine = blocks.filter((b) => b.date === today);
  const work = mine.filter((b) => b.source === 'goal' || b.source === 'task');
  const total = work.reduce((a, b) => a + blockSpan(b), 0);
  const done = work.filter((b) => b.status === 'done').reduce((a, b) => a + blockSpan(b), 0);
  const next = work.find((b) => b.status === 'planned' && toMin(b.start) >= nowMin);
  const week = blocks.filter((b) => b.source === 'goal' || b.source === 'task')
    .reduce((a, b) => a + blockSpan(b), 0);
  const weekFree = weekCapacity(profile, fixed).reduce((a, d) => a + d.free, 0);
  const date = new Date().toLocaleDateString('es-ES',
    { weekday: 'long', day: 'numeric', month: 'long' });
  const ctx = { goals, tasks, fixed, events, categories };

  return (
    <div>
      <p className="text-sm text-stone-500">{date[0].toUpperCase() + date.slice(1)}</p>
      <h1 className="mb-1 text-2xl font-semibold">
        Hola{profile.name ? `, ${profile.name}` : ''}
      </h1>
      <p className="mb-4 text-sm text-stone-500">
        {total > 0 ? `${formatHours(done)} hechas de ${formatHours(total)} planificadas hoy.`
          : 'Hoy no hay nada planificado.'}
        {profile.restDays.includes((new Date().getDay() + 6) % 7) && ' Es tu día de descanso.'}
      </p>
      {total > 0 && (
        <div className="mb-4 h-1.5 rounded-full bg-stone-200 dark:bg-stone-800">
          <div className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${Math.round((done / total) * 100)}%` }} />
        </div>
      )}
      <PendingProposal />
      <PlanNotices result={last} />
      <div className="mb-5 flex items-center gap-3">
        <Button onClick={() => (mine.length
          ? void propose({ reason: 'Replanificar desde ahora', origin: 'user' }) : void run())}>
          {busy ? 'Planificando…'
            : mine.length ? 'Replanificar desde ahora' : 'Planificar mi semana'}
        </Button>
        {week > 0 && (
          <span className="text-xs text-stone-500">
            Semana: {formatHours(week)} planificadas de {formatHours(weekFree)} libres
          </span>
        )}
      </div>
      {mine.length > 0 && <ReorgPanel />}
      {mine.length > 0 ? (
        <PlanTimeline blocks={mine} ctx={ctx} wake={profile.wakeTime} sleep={profile.sleepTime}
          nextId={next?.id}
          onMark={(b, s) => void setStatus(b.id, s)} />
      ) : goals.length === 0 && (
        <p className="text-sm text-stone-500">
          Añade objetivos en <Link className="underline" to="/perfil">Perfil</Link> para que
          pueda planificar tu día.
        </p>
      )}
    </div>
  );
}
