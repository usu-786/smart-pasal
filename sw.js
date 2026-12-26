const CACHE = 'sajilobiz-v24';
const SHELL = [
  './',
  './index.html',
  './style.css',
  './landing.css',
  './auth.css',
  './admin.css',
  './js/01-i18n.js',
  './js/02-core.js',
  './js/03-demo-data.js',
  './js/04-data.js',
  './js/05b-industry.js',
  './js/05-auth.js',
  './js/06-nav.js',
  './js/07-ui.js',
  './js/08-landing.js',
  './js/09a-shop.js',
  './js/09b-sales.js',
  './js/09c-people.js',
  './js/09d-staff.js',
  './js/09e-reports.js',
  './js/09f-setup.js',
  './js/09g-inventory.js',
  './js/09h-voice.js',
  './js/10-export.js',
  './js/11-boot.js',
  './manifest.webmanifest',
  './assets/vendor/qrcode.js',
  './assets/icons/sajilobiz-192.png',
  './assets/icons/sajilobiz-512.png',
  './assets/icons/sajilobiz-maskable-512.png',
  './assets/icons/sajilobiz-180.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    if (url.pathname.endsWith('/admin.html') || url.pathname.endsWith('/admin')) {
      event.respondWith(fetch(req));
      return;
    }
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Stale-while-revalidate for assets (fast response, fresh in background)
  event.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(req).then(cached => {
        const networkFetch = fetch(req).then(res => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => cached);
        return cached || networkFetch;
      })
    )
  );
});
