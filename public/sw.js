// Makes the site installable, and lets pages and exams that were opened before work without a connection.
// Recordings and accounts always need a connection.
const CACHE = 'naati-prep-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/favicon.svg', '/manifest.webmanifest']))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (key, r) => { if (r.ok && !r.redirected) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {}); } return r; };
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/audio/')) return;
  // pages: the newest version first, the saved one without a connection. Every address uses the same page file.
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then((r) => keep('/', r)).catch(() => caches.match('/')));
  // built files never change under the same name
  else if (u.pathname.startsWith('/assets/')) e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => keep(e.request, r))));
});
