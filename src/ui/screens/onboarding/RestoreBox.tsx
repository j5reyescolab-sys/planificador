import { useState } from 'react';
import { importBackup } from '../../../data/backup';
import { markBackup } from '../../../sync/google';
import { GoogleBackup } from '../../components/GoogleBackup';

/** «¿Ya usabas la app?»: recupera tu perfil desde un archivo o desde tu cuenta de Google. */
export function RestoreBox() {
  const [msg, setMsg] = useState('');
  const fromFile = async (f?: File) => {
    if (!f) return;
    try { await importBackup(await f.text()); markBackup(); location.reload(); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'No se pudo restaurar.'); }
  };
  return (
    <details className="mt-6 rounded-xl border border-stone-200 p-3 text-sm dark:border-stone-800">
      <summary className="cursor-pointer">¿Ya usabas la app? Recupera tu perfil</summary>
      <div className="mt-3 space-y-3">
        <label className="block text-xs text-stone-500">Desde un archivo de copia (.json)
          <input type="file" accept="application/json" aria-label="Archivo de copia"
            className="mt-1 block" onChange={(e) => void fromFile(e.target.files?.[0])} />
        </label>
        <GoogleBackup onRestored={() => location.reload()} />
        {msg && <p role="alert" className="text-xs text-red-600">{msg}</p>}
      </div>
    </details>
  );
}
