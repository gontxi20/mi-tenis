// Guarda el juego entero en el móvil para jugar sin conexión.
// Al cambiar cualquier archivo del juego hay que cambiar VERSION: así los móviles descargan la versión nueva.
const VERSION = 'ae2ad5dde8';
const CACHE = 'cincosets-' + VERSION;
const APP = ['./', 'index.html', 'fuentes.css', 'events.js', 'money.js', 'engine.js', 'scenes.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'fuentes/barlow-condensed-latin-600-normal.woff2', 'fuentes/barlow-condensed-latin-700-normal.woff2', 'fuentes/barlow-condensed-latin-800-italic.woff2', 'fuentes/barlow-condensed-latin-ext-600-normal.woff2', 'fuentes/barlow-condensed-latin-ext-700-normal.woff2', 'fuentes/barlow-condensed-latin-ext-800-italic.woff2', 'fuentes/barlow-latin-400-normal.woff2', 'fuentes/barlow-latin-500-normal.woff2', 'fuentes/barlow-latin-600-normal.woff2', 'fuentes/barlow-latin-700-normal.woff2', 'fuentes/barlow-latin-ext-400-normal.woff2', 'fuentes/barlow-latin-ext-500-normal.woff2', 'fuentes/barlow-latin-ext-600-normal.woff2', 'fuentes/barlow-latin-ext-700-normal.woff2'];

const descarga = (c, u) => fetch(new Request(u, { cache: 'no-cache' })).then((r) => { if (!r.ok) throw new Error(u); return c.put(u, r); });
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(APP.map((u) => descarga(c, u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // solo borra versiones viejas de este juego, nunca las copias de Mi Tenis
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('cincosets-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// el juego pregunta si está todo; si falta algo (otra app del mismo sitio pudo borrar la copia) se vuelve a bajar
self.addEventListener('message', (e) => {
  if (e.data !== 'comprueba') return;
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    for (const u of APP) if (!(await c.match(u))) await descarga(c, u);
    e.source.postMessage('listo');
  }).catch(() => e.source.postMessage('falta')));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && (await c.match('index.html'))) || fetch(e.request)));
});
