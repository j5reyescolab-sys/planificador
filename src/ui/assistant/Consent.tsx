import { useAssistant } from '../../state/useAssistant';

/** Primer uso: explica qué pasa con la voz antes de pedir el micrófono. */
export function Consent() {
  const grant = useAssistant((s) => s.grantConsent);
  return (
    <div className="m-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950
      dark:text-amber-100">
      <p className="font-medium">Antes de usar el micrófono</p>
      <ul className="mt-1 list-disc pl-5 text-xs">
        <li>Solo escucho mientras el botón está activo. Nunca en segundo plano.</li>
        <li>Tu navegador convierte la voz en texto; en Chrome puede enviar el audio a los
          servidores de Google para ello. Yo no guardo audio.</li>
        <li>Si prefieres, escribe: todo funciona igual.</li>
      </ul>
      <button type="button" onClick={grant}
        className="mt-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white">
        Entendido, activar voz
      </button>
    </div>
  );
}
