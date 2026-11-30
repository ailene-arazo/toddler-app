const CACHE = 'little-lights-v1';
const CAST = ['pip', 'pip-sleepy', 'dovey', 'dovey-pray', 'leo', 'ellie', 'hoot', 'hettie-pray', 'hettie-sleepy', 'chick-sleepy'];
const FILES = [
  './', 'index.html', 'style.css', 'data.js', 'app.js', 'manifest.webmanifest',
  'fonts/Poppins-Regular.ttf', 'fonts/Poppins-Medium.ttf', 'fonts/Poppins-Bold.ttf', 'fonts/Andika-Bold.ttf',
  'brand/kit/logo/wordmark.svg', 'brand/kit/logo/mark.svg', 'brand/kit/logo/icon-180.png', 'brand/kit/logo/icon-192.png', 'brand/kit/logo/icon-512.png',
  'brand/kit/world/meadow.svg', 'brand/kit/world/night.svg', ...CAST.map(c => `brand/kit/cast/${c}.svg`),
];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(async c => {
  await c.addAll(FILES);
  const m = await (await fetch('audio/manifest.json')).json();      // cache every voice file so the app works offline
  await c.addAll(['audio/manifest.json', ...new Set(Object.values(m))]);
})); });
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
// Network-first for our own files so updates show up; fall back to the cache when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
