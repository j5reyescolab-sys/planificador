import { useState } from 'react';
import { useProfile } from '../../../state/useProfile';
import { canNotify, showReminder } from '../../../notify';
import { Button, Field, Section } from '../../components/ui';

/** Avisos del navegador. Piden permiso solo al activarlos y nunca escuchan ni rastrean nada. */
export function RemindersSection() {
  const { profile, updateProfile } = useProfile();
  const [note, setNote] = useState('');
  if (!profile) return null;
  const supported = canNotify();
  const toggle = async (on: boolean) => {
    if (on && supported && Notification.permission !== 'granted') {
      const p = await Notification.requestPermission();
      if (p !== 'granted') { setNote('El navegador ha bloqueado los avisos.'); return; }
    }
    setNote('');
    await updateProfile({ reminders: on });
  };
  return (
    <Section title="Recordatorios"
      hint="La app te pregunta «¿lo has hecho?» al terminar cada actividad y te avisa
        cuando toca.">
      <Field label="Avisos del navegador">
        <input type="checkbox" className="h-5 w-5 accent-stone-800" checked={profile.reminders}
          disabled={!supported} onChange={(e) => void toggle(e.target.checked)} />
      </Field>
      {profile.reminders && (
        <div className="flex flex-wrap gap-2">
          {(['start', 'end'] as const).map((kind) => (
            <Button key={kind} variant="ghost" onClick={async () => {
              const ok = await showReminder(kind === 'start'
                ? { title: '¿Estás preparado para «Aviso de prueba»?', test: 'start', tag: 'test-s',
                  body: 'Empieza ahora. Pulsa ▶ Empiezo o ⏰ 15 min más tarde' }
                : { title: '¿Has hecho «Aviso de prueba»?', test: 'end', tag: 'test-e',
                  body: 'Pulsa ✓ Hecho o ✗ No hecho' });
              setNote(ok ? 'Aviso enviado: míralo en tus notificaciones y pulsa un botón.'
                : 'No he podido enviar el aviso. Revisa los permisos del navegador.');
            }}>{kind === 'start' ? 'Probar aviso de inicio' : 'Probar aviso de final'}</Button>
          ))}
        </div>
      )}
      {note && <p className="text-xs text-stone-500">{note}</p>}
      <p className="text-xs text-stone-500">
        {supported
          ? 'Funcionan mientras la app está abierta (aunque sea en segundo plano). Sin avisos, '
            + 'la pregunta aparece igualmente dentro de la app.'
          : 'Este navegador no admite avisos; la pregunta aparece dentro de la app.'}
      </p>
    </Section>
  );
}
