// Offline copy of the V2T page and engine. The speech models are kept by the page itself.
// fetch-v2t.mjs fills in the placeholders.
const CACHE = 'v2t-shell-__VERSION__';
const FILES = __FILES__;
const PAGE = new URL('./', self.location).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys
      .filter((key) => key.startsWith('v2t-shell-') && key !== CACHE)
      .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

// Page: newest version when the network answers quickly, saved copy otherwise.
async function page(request) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 4000);
  try {
    const response = await fetch(request, { signal: stop.signal, cache: 'no-cache' });
    if (!response.ok) throw new Error(String(response.status));
    return response;
  } catch {
    return (await (await caches.open(CACHE)).match(PAGE, { ignoreVary: true })) || Response.error();
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate') {
    event.respondWith(page(request));
    return;
  }
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(request, { ignoreSearch: true, ignoreVary: true }))
    .then((hit) => hit || fetch(request)));
});
