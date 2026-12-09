import { useEffect } from 'react';
import { useProposals } from '../../state/useProposals';
import { Button } from './ui';
import { ProposalCard } from './ProposalCard';

/** Muestra la propuesta pendiente, los avisos del motor y el «Deshacer» tras aceptar. */
export function PendingProposal() {
  const { pending, notice, applied, load, accept, reject, undo, dismiss } = useProposals();
  useEffect(() => { void load(); }, [load]);
  return (
    <>
      {pending && (
        <ProposalCard p={pending} onAccept={() => void accept()} onReject={() => void reject()} />
      )}
      {notice && (
        <div role="status" className={`mb-5 rounded-xl p-3 text-sm ${notice.tone === 'warn'
          ? 'bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100'
          : 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100'}`}>
          <p>{notice.text}</p>
          {notice.suggestions.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-xs">
              {notice.suggestions.map((s) => <li key={s}>{s}</li>)}
            </ul>
          )}
          <button type="button" className="mt-2 text-xs underline" onClick={dismiss}>Cerrar</button>
        </div>
      )}
      {applied && (
        <div role="status" className="mb-5 flex items-center gap-3 rounded-xl bg-stone-100 p-3
          text-sm dark:bg-stone-800">
          <span className="flex-1">Cambios aplicados.</span>
          <Button variant="ghost" onClick={() => void undo()}>Deshacer</Button>
          <button type="button" className="text-stone-400" aria-label="Cerrar" onClick={dismiss}>
            ✕
          </button>
        </div>
      )}
    </>
  );
}
