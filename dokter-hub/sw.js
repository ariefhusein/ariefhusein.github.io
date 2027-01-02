// Jaringan dulu agar selalu versi terbaru, simpanan dipakai saat offline
const C = 'dokterhub-v1', F = ['./', 'style.css', 'app.js', 'dokter.webp', 'manifest.webmanifest', 'ikon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('dokterhub-') && n != C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method != 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(r).then(x => { if (x.ok) { const y = x.clone(); e.waitUntil(caches.open(C).then(c => c.put(r.mode == 'navigate' ? './' : r, y))); } return x; })
    .catch(() => caches.match(r.mode == 'navigate' ? './' : r, { cacheName: C }).then(x => x || Response.error())));
});
