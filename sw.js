/* MoneyTailors Service Worker — V2.1 */
const CACHE = 'mt-v2-cache-v4';  /* bumped — forces all clients to drop old cache */
const STATIC = [
  '/', '/index.html', '/markets.html', '/tools.html', '/portfolio.html',
  '/css/style.css', '/js/main.js', '/js/calculators.js', '/js/fire-calculator.js',
  '/js/chart.min.js', '/js/news-ticker.js', '/images/logo.png', '/images/logo-icon.png',
  '/manifest.json'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(STATIC))
      .then(() => self.skipWaiting())   /* activate immediately, don't wait for old SW to die */
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE).map(k => {
          console.log('[SW] Deleting old cache:', k);
          return caches.delete(k);
        })
      ))
      .then(() => self.clients.claim())  /* take control of all open tabs immediately */
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  /* Network-first for API calls and external CDNs */
  if (url.hostname !== location.hostname) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }

  /* Network-first for HTML pages — always get fresh HTML */
  if (e.request.headers.get('accept') && e.request.headers.get('accept').includes('text/html')) {
    e.respondWith(
      fetch(e.request)
        .then(res => {
          if (res && res.status === 200) {
            caches.open(CACHE).then(c => c.put(e.request, res.clone()));
          }
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  /* Cache-first for static assets (CSS, JS, images) */
  e.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(e.request).then(cached => {
        const fresh = fetch(e.request).then(res => {
          if (res && res.status === 200) cache.put(e.request, res.clone());
          return res;
        });
        return cached || fresh;
      })
    )
  );
});
