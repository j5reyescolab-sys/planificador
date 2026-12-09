import { useState } from 'react';
import { useProfile } from '../../../state/useProfile';
import { Field, Section } from '../../components/ui';

/** Avisos del navegador. Piden permiso solo al activarlos y nunca escuchan ni rastrean nada. */
export function RemindersSection() {
  const { profile, updateProfile } = useProfile();
  const [note, setNote] = useState('');
  if (!profile) return null;
  const supported = typeof Notification !== 'undefined';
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
      {note && <p className="text-xs text-red-600">{note}</p>}
      <p className="text-xs text-stone-500">
        {supported
          ? 'Funcionan mientras la app está abierta (aunque sea en segundo plano). Sin avisos, '
            + 'la pregunta aparece igualmente dentro de la app.'
          : 'Este navegador no admite avisos; la pregunta aparece dentro de la app.'}
      </p>
    </Section>
  );
}
