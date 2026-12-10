import { useState } from 'react';
import { getClientId, googleRestore, googleSave, setClientId } from '../../sync/google';
import { Button } from './ui';

/** Copia en tu cuenta de Google: guardar y restaurar (también desde un dispositivo nuevo). */
export function GoogleBackup({ onRestored }: { onRestored: () => void }) {
  const [id, setId] = useState(getClientId());
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (what: 'save' | 'restore') => {
    setBusy(true); setMsg('');
    try {
      setClientId(id);
      if (what === 'save') { await googleSave(); setMsg('✓ Copia guardada en tu cuenta de Google.'); }
      else if (await googleRestore()) onRestored();
      else setMsg('Aún no hay ninguna copia en esta cuenta de Google.');
    } catch (e) { setMsg(e instanceof Error ? e.message : 'No se pudo.'); }
    setBusy(false);
  };
  return (
    <div className="space-y-2 text-sm">
      <label className="block text-xs text-stone-500">ID de cliente de Google (se configura una
        vez; pasos en docs/publicar.md)
        <input value={id} onChange={(e) => setId(e.target.value)} aria-label="ID de cliente de Google"
          placeholder="xxxx.apps.googleusercontent.com"
          className="mt-1 w-full rounded-lg border border-stone-300 bg-transparent px-2 py-1
            dark:border-stone-700" />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void run('save')}>{busy ? 'Un momento…' : 'Guardar en Google'}</Button>
        <Button variant="ghost" onClick={() => void run('restore')}>Restaurar de Google</Button>
      </div>
      {msg && <p role="status" className="text-xs text-stone-500">{msg}</p>}
    </div>
  );
}
