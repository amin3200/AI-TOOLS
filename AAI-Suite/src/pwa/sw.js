// Service worker of the offline site. Placeholders are filled by build-site.mjs.
// Only the app's own files are cached: forecasts and map tiles are never served
// from here, so old weather data cannot pass for a current forecast.
const SHELL = 'aai-shell-__SHELL_VERSION__';
const LIBS = 'aai-libs-__LIBS_VERSION__';
const SHELL_FILES = __SHELL_FILES__;
const LIB_FILES = __LIB_FILES__;
const PAGE = new URL('./', self.location).href;
const fresh = (url) => new Request(url, { cache: 'reload' });

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL)
    .then((cache) => cache.addAll(SHELL_FILES.map(fresh)))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys
      .filter((key) => key.startsWith('aai-') && key !== SHELL && key !== LIBS)
      .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

// The large OCR files are fetched after install, one at a time, and only if missing.
async function cacheLibs() {
  const cache = await caches.open(LIBS);
  for (const file of LIB_FILES) {
    if (!(await cache.match(file, { ignoreVary: true }))) await cache.add(fresh(file));
  }
}

self.addEventListener('message', (event) => {
  if (event.data !== 'cache-libs') return;
  event.waitUntil(cacheLibs().then(
    () => event.source.postMessage('offline-ready'),
    () => event.source.postMessage('offline-failed'),
  ));
});

// Page: newest version when the network answers quickly, cached copy otherwise.
async function page(request) {
  const cache = await caches.open(SHELL);
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 4000);
  try {
    const response = await fetch(request, { signal: stop.signal, cache: 'no-cache' });
    if (!response.ok) throw new Error(String(response.status));
    await cache.put(PAGE, response.clone());
    return response;
  } catch {
    return (await cache.match(PAGE, { ignoreVary: true })) || Response.error();
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(PAGE)) return;
  const path = url.origin + url.pathname;
  if (request.mode === 'navigate' && (path === PAGE || path === `${PAGE}index.html`)) {
    event.respondWith(page(request));
    return;
  }
  event.respondWith(caches.match(request, { ignoreSearch: true, ignoreVary: true })
    .then((hit) => hit || fetch(request)));
});
