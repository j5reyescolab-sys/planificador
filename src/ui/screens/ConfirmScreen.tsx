import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { db } from '../../data/db';
import { blockSpan, toMin } from '../../domain/time';
import { usePlan } from '../../state/usePlan';

/** Destino de los botones de la notificación: apunta la respuesta y lo confirma en pantalla. */
export function ConfirmScreen() {
  const [q] = useSearchParams();
  const { setStatus, editBlock } = usePlan();
  const [msg, setMsg] = useState('');
  useEffect(() => {
    const act = q.get('s');
    const ids = (q.get('ids') ?? '').split(',').filter(Boolean);
    const test = !!q.get('test');
    void (async () => {
      if (act === 'start') {
        return setMsg(test ? '▶ Empiezo: el aviso de inicio funciona.'
          : '▶ ¡A por ello! Te preguntaré cuando acabe.');
      }
      if (act === 'snooze') {
        if (test) return setMsg('⏰ 15 min más tarde: el aviso de inicio funciona.');
        const b = ids[0] ? await db.planBlocks.get(ids[0]) : undefined;
        const err = b && await editBlock(b.id, { date: b.date, durationMin: blockSpan(b),
          start: `${String(Math.floor((toMin(b.start) + 15) / 60)).padStart(2, '0')}:${
            String((toMin(b.start) + 15) % 60).padStart(2, '0')}` });
        return setMsg(err ? `No he podido moverlo 15 min: ${err}` : '⏰ Movido 15 min más tarde.');
      }
      const s = act === 'done' ? 'done' : 'skipped';
      for (const id of ids) await setStatus(id, s);
      const word = s === 'done' ? '✓ Hecho' : '✗ No hecho';
      setMsg(test ? `${word}: el aviso de final funciona.` : `${word}: apuntado.`);
    })();
  }, [q, setStatus, editBlock]);
  return (
    <div role="status" className="mt-10 text-center">
      <p className="text-lg">{msg || 'Apuntando…'}</p>
      <Link to="/hoy" className="mt-4 inline-block text-sm underline">Ir a Hoy</Link>
    </div>
  );
}
