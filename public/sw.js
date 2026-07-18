// Auto-Purging & Pass-Through Service Worker
// Designed to prevent stale browser caching in dev, preview, and prototype environments.

self.addEventListener('install', (event) => {
  // Force active state immediately without waiting
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Claim all client windows and purge all active cache storages
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          console.log('Purging Service Worker Cache:', cacheName);
          return caches.delete(cacheName);
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Pass-through: do not intercept or cache any request.
  // This allows the browser to always fetch fresh static assets from the live container.
  return;
});
