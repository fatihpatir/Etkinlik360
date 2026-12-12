const INJECTED_CACHE_NAME = 'efh-v1797108796864';
const CACHE_NAME = INJECTED_CACHE_NAME.startsWith('__CACHE_')
  ? 'efh-dev-v1'
  : INJECTED_CACHE_NAME;

const PRECACHE_URLS = [
  "./",
  "./assets/html2canvas.esm-B0tyYwQk.js",
  "./assets/index-C06dQewt.js",
  "./assets/index-C7mEl8MG.css",
  "./assets/index.es-Cvux_-r1.js",
  "./assets/purify.es-BwoZCkIS.js",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
  "./index.html",
  "./manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      if (PRECACHE_URLS.length > 0) {
        return cache.addAll(PRECACHE_URLS);
      }
      return cache.addAll(['./', './index.html', './manifest.webmanifest']);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key.startsWith('efh-'))
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Sadece aynı kökten gelen istekleri önbelleğe al (harici API yoktur)
  if (url.origin !== self.location.origin) return;

  // Gezinme istekleri için network-first, çevrimdışıysa önbellekten sun
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match('./index.html') || caches.match('./'))
        )
    );
    return;
  }

  // Statik varlıklar için cache-first, arka planda güncelleme yok veya ağa düş
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      });
    })
  );
});
