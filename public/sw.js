/* Service worker: la app funciona sin conexión. Todo vive en el dispositivo (IndexedDB);
 * aquí solo se guardan los archivos de la app. Sube VERSION para forzar una actualización. */
const VERSION = 'v3';
const CACHE = `planificador-${VERSION}`;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest']))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(
    ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Páginas: red primero (siempre la última versión) y, sin red, la copia guardada.
  // Resto (js, css, iconos con hash): copia guardada primero y se refresca en segundo plano.
  const page = req.mode === 'navigate';
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(page ? './' : req);
    const fresh = fetch(req).then((res) => {
      if (res.ok) cache.put(page ? './' : req, res.clone());
      return res;
    }).catch(() => null);
    if (page) return (await fresh) ?? hit ?? Response.error();
    return hit ?? (await fresh) ?? Response.error();
  })());
});

// Botones de las notificaciones: ✓ Hecho / ✗ No hecho abren la app que apunta la respuesta.
async function openApp(hash) {
  const url = new URL(`./${hash}`, self.registration.scope).href;
  const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const c of all) {
    if ('focus' in c) { await c.focus(); if ('navigate' in c) return c.navigate(url); }
  }
  return clients.openWindow(url);
}

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const d = e.notification.data || {};
  const test = d.test ? '&test=1' : '';
  let hash = '#/hoy';
  if ((e.action === 'start' || e.action === 'snooze') && (d.startId || d.test)) {
    hash = `#/confirmar?s=${e.action}&ids=${d.startId || ''}${test}`;
  } else if ((e.action === 'done' || e.action === 'skipped') && ((d.ids || []).length || d.test)) {
    hash = `#/confirmar?s=${e.action}&ids=${(d.ids || []).join(',')}${test}`;
  }
  e.waitUntil(openApp(hash));
});
