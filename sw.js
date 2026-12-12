// Offline cache for Foxlings. Every asset the app uses is listed in assets.json (built by tools/build_assets.js).
const CACHE = 'foxlings-v21';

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

// Safari plays <audio> by asking for byte ranges ("Range: bytes=0-1"). A cached full file is not a valid
// answer, so iPad refuses to play it. Build a proper 206 Partial Content reply from the cached file.
async function rangeReply(req, res) {
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!m || !res) return res;
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  const start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
  const end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206, statusText: 'Partial Content',
    headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Audio is never routed through the service worker: iPad Safari often refuses to play media that a
  // service worker answered (even a plain pass-through). The browser loads it directly instead.
  if (req.headers.has('range') || /\.(mp3|m4a|ogg|wav)(\?|$)/.test(req.url) || req.destination === 'audio') return;
  // Network-first for our own files so updates show up; fall back to the cache when offline.
  // cache: 'no-cache' makes the browser check with the server every time, instead of quietly reusing an old
  // copy it kept from before (which left devices running yesterday's app.js after an update).
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
    if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req)));
});
