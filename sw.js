const CACHE_NAME = 'bikinin-website-v1';
const BASE_PATH = '/Bikinin-Website/';
const urlsToCache = [
  BASE_PATH,
  BASE_PATH + 'index.html',
  BASE_PATH + 'manifest.webmanifest',
  BASE_PATH + 'assets/icons/icon-192x192.png',
  BASE_PATH + 'assets/icons/icon-512x512.png'
];

// Instalasi & Caching aset dasar
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[SW] Caching app shell');
        // Menggunakan Promise.all agar tidak gagal total jika satu gambar belum ada
        return Promise.all(urlsToCache.map(url => 
          cache.add(url).catch(err => console.log('[SW] Gagal cache:', url))
        ));
      })
  );
  self.skipWaiting();
});

// Strategi Fetch: Network First, fallback ke Cache
self.addEventListener('fetch', event => {
  // Jangan cache request ke GAS atau Supabase
  if (event.request.url.includes('script.google.com') || event.request.url.includes('supabase.co')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // Jika response valid, update cache
        if (response && response.status === 200 && event.request.method === 'GET') {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Jika offline, cari di cache
        return caches.match(event.request).then(response => {
          if (response) {
            return response;
          }
          // Fallback ke index.html jika navigasi gagal (untuk SPA)
          if (event.request.mode === 'navigate') {
            return caches.match(BASE_PATH + 'index.html');
          }
        });
      })
  );
});

// Aktivasi & Bersihkan cache lama
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});
