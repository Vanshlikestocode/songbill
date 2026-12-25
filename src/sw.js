// Keeps the whole theatre for offline use. The ear (90 MB) is kept by its worker, only once someone listens.
const NAME = 'songbill-' + VERSION;
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('songbill-') && !k.startsWith('songbill-ear') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/ear/')) return;
  e.respondWith(caches.open(NAME).then((c) => c.match(e.request, { ignoreSearch: true })).then(async (r) => {
    if (!r) return fetch(e.request); const range = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || ''); if (!range) return r; // Safari asks for sound in pieces
    const b = await r.arrayBuffer(), a = +range[1], z = range[2] ? Math.min(+range[2], b.byteLength - 1) : b.byteLength - 1; return new Response(b.slice(a, z + 1), { status: 206, headers: { 'content-type': r.headers.get('content-type'), 'content-range': `bytes ${a}-${z}/${b.byteLength}`, 'accept-ranges': 'bytes' } });
  }));
});
