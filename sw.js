/* CommerceLab offline cache. tools/build_site.js fills in the build id and the file list; the cache is rebuilt
   whenever any site file changes. Sign-in, the API (/v1) and the database are never cached. */
'use strict';
const BUILD = '__BUILD__';
const FILES = [/*__FILES__*/];
const CACHE = 'cl-' + BUILD;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/'].concat(FILES))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cl-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/v1/') || url.pathname.startsWith('/.netlify/')) return;
  if (req.mode === 'navigate') {
    // Pages: newest from the network; cached copy (or the offline page) when there is no connection.
    e.respondWith(fetch(req).catch(() => caches.match(url.pathname === '/admin.html' ? '/offline.html' : '/')
      .then((r) => r || caches.match('/offline.html'))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
