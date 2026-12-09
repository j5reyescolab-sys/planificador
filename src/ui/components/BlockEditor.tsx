import { useState } from 'react';
import { usePlan } from '../../state/usePlan';
import { blockSpan } from '../../domain/time';
import type { PlanBlock } from '../../domain/types';
import { Button } from './ui';

/** Cambia cuándo y cuánto dura un objetivo o tarea: día, hora de inicio y duración. */
export function BlockEditor({ b, onDone }: { b: PlanBlock; onDone: () => void }) {
  const editBlock = usePlan((s) => s.editBlock);
  const [date, setDate] = useState(b.date);
  const [start, setStart] = useState(b.start);
  const [dur, setDur] = useState(blockSpan(b));
  const [err, setErr] = useState('');
  const save = async () => {
    const e = await editBlock(b.id, { date, start, durationMin: dur });
    if (e) setErr(e); else onDone();
  };
  const input = 'rounded-lg border border-stone-300 bg-transparent px-2 py-1 dark:border-stone-700';
  return (
    <div className="mt-2 space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1">Día
          <input type="date" className={input} value={date} aria-label="Día"
            onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
        <label className="flex items-center gap-1">Hora
          <input type="time" className={input} value={start} aria-label="Hora de inicio"
            onChange={(e) => e.target.value && setStart(e.target.value)} /></label>
        <label className="flex items-center gap-1">Dura
          <input type="number" min={5} step={5} className={`${input} w-20`} value={dur}
            aria-label="Duración en minutos"
            onChange={(e) => setDur(Math.max(5, +e.target.value))} /> min</label>
      </div>
      {err && <p role="alert" className="text-xs text-red-600">{err}</p>}
      <div className="flex gap-2">
        <Button onClick={() => void save()}>Guardar</Button>
        <Button variant="ghost" onClick={onDone}>Cancelar</Button>
      </div>
      <p className="text-[11px] text-stone-400">
        Queda fijado: al replanificar no se moverá.
      </p>
    </div>
  );
}
