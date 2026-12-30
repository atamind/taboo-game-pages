const CACHE = 'tabu-v2';
const base = new URL('./', self.location.href);
const asset = (path) => new URL(path, base).href;
const core = ['', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'data/taboo_tr.json'].map(asset);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(core);
    const html = await (await cache.match(asset(''))).text();
    const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1])
      .filter((url) => url.includes('/assets/') || url.startsWith('./assets/'));
    await cache.addAll(urls.map((url) => new URL(url, base).href));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('tabu-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(base.pathname)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) { const clone = response.clone(); void caches.open(CACHE).then((cache) => cache.put(asset(''), clone)); }
      return response;
    }).catch(async () => (await caches.match(asset(''))) || Response.error()));
    return;
  }
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => {
    if (response.ok) { const clone = response.clone(); void caches.open(CACHE).then((cache) => cache.put(request, clone)); }
    return response;
  })));
});
