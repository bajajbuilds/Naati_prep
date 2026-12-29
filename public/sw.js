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

// Flashcard reminders. Tapping one opens that set of cards.
self.addEventListener('push', (e) => {
  let n = {}; try { n = e.data.json().notification || {}; } catch { /* show the plain one */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(n.title || 'Your flashcards are ready', { body: n.body || 'Tap to start.', icon: '/icon-192.png', tag: 'cards', renotify: true, data: { url: n.navigate || '/cards' } }),
    self.navigator.setAppBadge?.(1).catch(() => {})
  ]));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const u = new URL(e.notification.data?.url || '/cards', location.origin), to = u.pathname + u.search;
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window' }))[0]; if (!open) return self.clients.openWindow(to);
    await open.focus().catch(() => {}); open.postMessage({ go: to });
  })());
});
