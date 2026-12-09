/* Service worker: la app funciona sin conexión. Todo vive en el dispositivo (IndexedDB);
 * aquí solo se guardan los archivos de la app. Sube VERSION para forzar una actualización. */
const VERSION = 'v1';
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
