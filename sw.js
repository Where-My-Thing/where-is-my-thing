/* Keeps a copy of the app itself, so that it opens without a connection.
   Online, the newest version is always used. Personal data is never stored here. */
const CACHE = 'where-is-my-thing';
const FILES = [
  './',
  'index.html',
  'style.css',
  'config.js',
  'icon.svg',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'fonts/rubik-latin-wght-normal.woff2',
  'fonts/rubik-latin-ext-wght-normal.woff2',
  'lib/local-store.js',
  'lib/three.min.js',
  'lib/OrbitControls.js',
  'lang/de.js',
  'lang/zh.js',
  ...['i18n', 'data', 'store', 'places', 'checks', 'scene', 'guide', 'pages', 'actions', 'sync', 'main'].map(f => `js/${f}.js`),
];
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then(c => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const fresh = await fetch(e.request);
        if (fresh.ok) await cache.put(e.request, fresh.clone());
        return fresh;
      } catch (error) {
        return (
          (await cache.match(e.request, { ignoreSearch: true })) ||
          (e.request.mode === 'navigate' && (await cache.match('./'))) ||
          Response.error()
        );
      }
    })(),
  );
});
