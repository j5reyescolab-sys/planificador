import { useState } from 'react';
import { useProposals } from '../../state/useProposals';
import { Button } from './ui';

/** Cambia la hora de una comida SOLO ese día (la rutina del perfil no se toca). */
export function MealTimeEditor({ date, meal, start, onDone }: {
  date: string; meal: string; start: string; onDone: () => void;
}) {
  const propose = useProposals((s) => s.propose);
  const [time, setTime] = useState(start);
  const save = () => {
    onDone();
    void propose({ reason: `${meal} a las ${time} solo este día`, origin: 'user',
      addLimits: [{ id: `meal|${date}|${meal}`, date, kind: 'mealAt', time, meal }] });
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label className="flex items-center gap-2">
        <span className="text-stone-500">{meal} a las</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)}
          aria-label={`Hora de ${meal}`}
          className="rounded-lg border border-stone-300 bg-transparent px-2 py-1
            dark:border-stone-700" />
      </label>
      <Button onClick={save}>Solo este día</Button>
      <Button variant="ghost" onClick={onDone}>Cancelar</Button>
    </div>
  );
}
