// Keeps a copy of Match Day on the device so it opens with no signal.
// When there is a signal the newest version is always fetched first.
const CACHE = 'match-day-1.5';
const FILES = ['/match-day', '/match-day/app.css?v=1.4', '/match-day/account.js?v=1.4', '/match-day/app.js?v=1.4', '/match-day/sample.js?v=1.4', '/match-day/gate.js', '/match-day/manifest.webmanifest?v=2', '/match-day/install.js?v=1', '/match-day/icon-180.png', '/match-day/icon-192.png', '/match-day/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('match-day-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith('/match-day')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then(hit => hit || caches.match('/match-day'))));
});
