// Offline cache for Little Lights. Every asset the app uses is listed in assets.json (built by tools/build_assets.js).
const CACHE = 'little-lights-v5';

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async c => {
    const list = await (await fetch('assets.json')).json();
    const m = await (await fetch('audio/manifest.json')).json();
    await c.addAll(['./', 'assets.json', 'audio/manifest.json', ...list, ...new Set(Object.values(m))]);
  }));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
// Network-first for our own files so updates show up; fall back to the cache when offline.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
