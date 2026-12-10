import { useEffect, useRef, useState } from 'react';
import { exportBackup, importBackup } from '../../../data/backup';
import { Button, Section } from '../../components/ui';
import { GoogleBackup } from '../../components/GoogleBackup';
import { markBackup } from '../../../sync/google';

interface InstallEvent extends Event { prompt: () => Promise<void> }

/** Instalar como app y copia de seguridad (los datos solo viven en este dispositivo). */
export function AppSection() {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad/i.test(navigator.userAgent);
  useEffect(() => {
    const h = (e: Event) => { e.preventDefault(); setPrompt(e as InstallEvent); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  const save = async () => {
    const url = URL.createObjectURL(new Blob([await exportBackup()], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url,
      download: `planificador-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(url);
    markBackup();
    setMsg('Copia guardada.');
  };
  const load = async (f?: File) => {
    if (!f || !confirm('Esto sustituye todos tus datos actuales. ¿Continuar?')) return;
    try { await importBackup(await f.text()); location.reload(); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'No se pudo restaurar.'); }
  };

  return (
    <Section title="App y copia de seguridad"
      hint="Tus datos están solo en este dispositivo: guarda una copia de vez en cuando.">
      {!standalone && prompt && (
        <Button onClick={() => void prompt.prompt()}>Instalar como app</Button>
      )}
      {!standalone && !prompt && ios && (
        <p className="text-sm text-stone-500">
          Para instalarla: botón Compartir de Safari → «Añadir a pantalla de inicio».
        </p>
      )}
      {standalone && <p className="text-sm text-green-700">✓ Instalada: funciona sin conexión.</p>}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void save()}>Guardar copia</Button>
        <Button onClick={() => file.current?.click()}>Restaurar copia</Button>
        <input ref={file} type="file" accept="application/json" className="hidden"
          aria-label="Archivo de copia" onChange={(e) => void load(e.target.files?.[0])} />
      </div>
      <GoogleBackup onRestored={() => location.reload()} />
      {msg && <p role="status" className="text-xs text-stone-500">{msg}</p>}
    </Section>
  );
}
