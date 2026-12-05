const CACHE_NAME = 'autopay-tracker-v2';

const APP_SHELL_PATHS = [
  './',
  './dashboard/',
  './import/',
  './subscription/',
  './settings/',
  './index.txt',
  './dashboard/index.txt',
  './import/index.txt',
  './subscription/index.txt',
  './settings/index.txt',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const path of APP_SHELL_PATHS) {
        try {
          const response = await fetch(new Request(path, { cache: 'reload' }));
          if (response.ok) {
            await cache.put(new Request(path), response);
          }
        } catch {
          // Ignore optional assets not present
        }
      }
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network first with cached page / app shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreSearch: true });
          if (cached) return cached;
          const rootFallback = await caches.match('./');
          if (rootFallback) return rootFallback;
          return new Response('Offline — please reconnect once to cache this page.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        })
    );
    return;
  }

  // Static assets (_next/static, fonts, icons, RSC payloads): cache first with ignoreSearch fallback
  event.respondWith(
    caches.match(request).then(async (cached) => {
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      } catch {
        const ignoreSearchMatch = await caches.match(request, { ignoreSearch: true });
        if (ignoreSearchMatch) return ignoreSearchMatch;
        return new Response('', { status: 504 });
      }
    })
  );
});
