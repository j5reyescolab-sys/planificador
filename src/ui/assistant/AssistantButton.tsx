import { useAssistant } from '../../state/useAssistant';
import { AssistantSheet } from './AssistantSheet';

/** Botón flotante de micrófono, visible en todas las pantallas. */
export function AssistantButton() {
  const { open, setOpen, status } = useAssistant();
  return (
    <>
      {!open && (
        <button type="button" aria-label="Abrir asistente de voz" onClick={() => setOpen(true)}
          className={`fixed bottom-20 right-4 z-40 h-14 w-14 rounded-full bg-sky-600 text-2xl
            text-white shadow-lg md:bottom-6 md:right-6 ${status === 'listening'
            ? 'animate-pulse' : ''}`}>🎤</button>
      )}
      <AssistantSheet />
    </>
  );
}
