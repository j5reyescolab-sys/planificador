import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { usePlan } from '../../state/usePlan';

/** Destino de los botones de la notificación: apunta la respuesta y lo confirma en pantalla. */
export function ConfirmScreen() {
  const [q] = useSearchParams();
  const setStatus = usePlan((s) => s.setStatus);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    const s = q.get('s') === 'done' ? 'done' : 'skipped';
    const ids = (q.get('ids') ?? '').split(',').filter(Boolean);
    void (async () => {
      for (const id of ids) await setStatus(id, s);
      const word = s === 'done' ? '✓ Hecho' : '✗ No hecho';
      setMsg(q.get('test') ? `${word}: las notificaciones y sus botones funcionan.`
        : `${word}: apuntado.`);
    })();
  }, [q, setStatus]);
  return (
    <div role="status" className="mt-10 text-center">
      <p className="text-lg">{msg || 'Apuntando…'}</p>
      <Link to="/hoy" className="mt-4 inline-block text-sm underline">Ir a Hoy</Link>
    </div>
  );
}
