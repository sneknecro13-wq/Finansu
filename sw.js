const CACHE_NAME = 'finance-app-v15';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './1.png',
  './2.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first для GET-запитів, інші методи (POST тощо) не кешуються
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isFont = url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com');

  // Не кешуємо виклики зовнішніх API (Telegram, Google Script, курси валют) через SW
  if (url.origin !== self.location.origin && !isFont) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const cacheable = response && response.status === 200 && (
          response.type === 'basic' || (isFont && (response.type === 'cors' || response.type === 'opaque'))
        );
        if (cacheable) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
