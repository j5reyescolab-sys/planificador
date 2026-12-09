export interface Reminder {
  title: string; body: string; tag: string;
  /** Bloques a confirmar: la notificación lleva los botones ✓ Hecho / ✗ No hecho. */
  ids?: string[];
  /** Aviso de prueba (Perfil): al pulsar un botón se enseña que funciona. */
  test?: boolean;
}

export const canNotify = () => typeof Notification !== 'undefined';

/** Muestra un aviso del sistema. Usa el service worker (único modo en móvil, con botones). */
export async function showReminder(r: Reminder): Promise<boolean> {
  if (!canNotify() || Notification.permission !== 'granted') return false;
  const actions = r.ids || r.test
    ? [{ action: 'done', title: '✓ Hecho' }, { action: 'skipped', title: '✗ No hecho' }] : [];
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(r.title, { body: r.body, tag: r.tag, icon: './icon-192.png',
        actions, data: { ids: r.ids, test: r.test } } as NotificationOptions);
      return true;
    }
    new Notification(r.title, { body: r.body, tag: r.tag });
    return true;
  } catch { return false; }
}
