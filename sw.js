const CACHE = 'tabu-v3';
const base = new URL('./', self.location.href);
const asset = (path) => new URL(path, base).href;
const core = ['', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'data/taboo_tr.json'].map(asset);
const fresh = (request) => fetch(request, { cache: 'no-store' });
const save = async (request, response) => {
  if (!response.ok) return;
  const cache = await caches.open(CACHE);
  await cache.put(request, response.clone());
};

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    for (const url of core) {
      const response = await fresh(url);
      if (!response.ok) throw new Error(`PWA dosyası alınamadı: ${url}`);
      await save(url, response);
    }
    const cache = await caches.open(CACHE);
    const html = await (await cache.match(asset(''))).text();
    const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1])
      .filter((url) => url.includes('/assets/') || url.startsWith('./assets/'));
    for (const url of urls) {
      const target = new URL(url, base).href;
      const response = await fresh(target);
      if (!response.ok) throw new Error(`PWA dosyası alınamadı: ${target}`);
      await save(target, response);
    }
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
  const fallback = request.mode === 'navigate' ? asset('') : request;
  event.respondWith((async () => {
    let response;
    try { response = await fresh(request); }
    catch { return (await caches.match(fallback)) || Response.error(); }
    if (response.ok) await save(request.mode === 'navigate' ? asset('') : request, response);
    return response;
  })());
});
