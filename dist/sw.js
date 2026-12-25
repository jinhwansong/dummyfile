const CACHE_NAME = 'nuri-static-f3e637a7d75a-71e31493';
const CACHE_PREFIX = 'nuri-static-';
const CORE_URLS = [
  '/',
  '/guide/',
  '/desktop/',
  '/tools/meta-cleaner/',
  '/tools/document-cleaner/',
  '/tools/safe-pdf/',
  '/tools/color-access-guard/',
  '/tools/safe-qr-linkcheck/',
  '/tools/faceshield-local/',
  '/tools/clean-archive/',
  '/tools/cleanspace-finder/',
  '/tools/easyread-companion/',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/nuriclean-windows-ko.webp',
  '/nuriclean-windows-en.webp',
];
const ASSET_URLS = [
  "/shell.css?v=f3e637a7d75a",
  "/shell.mjs?v=f3e637a7d75a",
  "/nuri-assets/_commonjsHelpers-CqkleIqs.js",
  "/nuri-assets/archive-BqNx_FyI.js",
  "/nuri-assets/browser-Bkc5LjcN.js",
  "/nuri-assets/browser-CsldhXef.js",
  "/nuri-assets/browser-_UCOGylI.js",
  "/nuri-assets/documents-BcTKTeDr.js",
  "/nuri-assets/es-BwyUARoY.js",
  "/nuri-assets/es-DesrPCap.js",
  "/nuri-assets/index-BW-IseUp.js",
  "/nuri-assets/index-Ban2GSST.css",
  "/nuri-assets/jsQR-CGUu7bS8.js",
  "/nuri-assets/nuri-ui-tBwD_p6X.woff2",
  "/nuri-assets/pdf-AVAxhmeW.js",
  "/nuri-assets/pdf-thumbs-B5TryQQz.js",
  "/nuri-assets/pdf-worker-B9iW-Sun.js",
  "/nuri-assets/worker-DhbhqIC9.js"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          [...CORE_URLS, ...ASSET_URLS].map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => {}),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheable(response) {
  return Boolean(response && response.ok && response.type === 'basic');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;
  if (url.pathname.startsWith('/downloads/')) return;

  // HTML navigations: network-first with cache fallback so updates arrive promptly while offline works.
  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (isCacheable(response)) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request, { ignoreSearch: true });
          if (cached) return cached;
          return CORE_URLS.includes(url.pathname) ? (await caches.match('/')) || Response.error() : Response.error();
        }),
    );
    return;
  }

  // Hashed Vite assets: cache-first for instant offline loads.
  if (url.pathname.startsWith('/nuri-assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (isCacheable(response)) {
              const copy = response.clone();
              event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)));
            }
            return response;
          })
          .catch(() => Response.error());
      }),
    );
    return;
  }

  // Other same-origin static assets (icons, images, fonts, wasm, manifest): stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (isCacheable(response)) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)));
          }
          return response;
        })
        .catch(() => cached || Response.error());

      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      return network;
    }),
  );
});
