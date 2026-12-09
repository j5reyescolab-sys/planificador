import { useState } from 'react';
import { blockSpan, formatHours } from '../../../domain/time';
import { colorOf, labelOf, type LabelCtx } from '../../../domain/blockLabel';
import { isMovable } from '../../../domain/calendar';
import type { PlanBlock } from '../../../domain/types';
import { Button } from '../../components/ui';
import { BlockEditor } from '../../components/BlockEditor';
import { MealTimeEditor } from '../../components/MealTimeEditor';

/** Detalle del bloque seleccionado con sus acciones. */
export function BlockSheet({ b, ctx, onStatus, onRemove, onCancelEvent, onClose }: {
  b: PlanBlock; ctx: LabelCtx; onStatus: (s: PlanBlock['status']) => void;
  onRemove: () => void; onCancelEvent: () => void; onClose: () => void;
}) {
  const movable = isMovable(b);
  const [editing, setEditing] = useState(false);
  return (
    <div className="fixed inset-x-2 bottom-20 z-20 mx-auto max-w-md rounded-2xl border
      border-stone-200 bg-white p-4 shadow-xl md:bottom-6 dark:border-stone-700 dark:bg-stone-900">
      <div className="flex items-start gap-3">
        <span className="mt-1 h-3 w-3 rounded-full"
          style={{ background: colorOf(b, ctx.categories) }} />
        <div className="flex-1">
          <div className="font-medium">{labelOf(b, ctx)}</div>
          <div className="text-xs text-stone-500">
            {b.date} · {b.start}–{b.end} · {formatHours(blockSpan(b))}
            {b.locked && movable && ' · fijado por ti'}
          </div>
        </div>
        <button type="button" aria-label="Cerrar" className="text-stone-400"
          onClick={onClose}>✕</button>
      </div>
      {movable ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => onStatus(b.status === 'done' ? 'planned' : 'done')}>
            {b.status === 'done' ? 'Deshacer hecho' : 'Marcar hecho'}
          </Button>
          <Button variant="ghost"
            onClick={() => onStatus(b.status === 'skipped' ? 'planned' : 'skipped')}>
            {b.status === 'skipped' ? 'Recuperar' : 'Saltar'}
          </Button>
          <Button variant="ghost" onClick={() => setEditing(!editing)}>Editar hora</Button>
          <Button variant="danger" onClick={onRemove}>Quitar</Button>
        </div>
      ) : null}
      {movable ? (editing && (
        <BlockEditor b={b} onDone={() => { setEditing(false); onClose(); }} />
      )) : b.source === 'event' ? (
        <div className="mt-3">
          <Button variant="danger" onClick={onCancelEvent}>Cancelar compromiso</Button>
          <p className="mt-2 text-[11px] text-stone-400">
            Te propondré cómo aprovechar el hueco; tú decides.
          </p>
        </div>
      ) : b.source === 'meal' ? (
        <div className="mt-3">
          <MealTimeEditor date={b.date} meal={b.refId ?? 'Comida'} start={b.start}
            onDone={onClose} />
          <p className="mt-2 text-[11px] text-stone-400">
            Solo cambia este día. Tu rutina de comidas se edita en Perfil.
          </p>
        </div>
      ) : (
        <p className="mt-2 text-xs text-stone-500">
          Es parte de tu rutina o un compromiso fijo. Cámbialo en Perfil.
        </p>
      )}
      {movable && <p className="mt-2 text-[11px] text-stone-400">
        Arrastra el bloque para moverlo a otra hora o día.</p>}
    </div>
  );
}
