/**
 * DHANYA Service Worker — Offline App Shell Cache (Network-first, zero rewrite poisoning)
 */
const CACHE_NAME = 'dhanya-shell-v4';
const SHELL_ASSETS = [
  '/assets/icons/logo.svg',
  '/css/variables.css',
  '/css/themes.css',
  '/css/global.css',
  '/css/layout.css',
  '/css/components.css',
  '/css/dashboard.css',
  '/css/productivity.css',
  '/css/memories.css',
  '/css/responsive.css',
  '/js/config.js',
  '/js/router.js',
  '/js/api.js',
  '/js/auth.js',
  '/js/state.js',
  '/js/theme-manager.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(SHELL_ASSETS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isCacheableAsset(url, res) {
  if (!res || !res.ok || url.origin !== self.location.origin) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (url.pathname.endsWith('.js') && !ct.includes('javascript')) return false;
  if (url.pathname.endsWith('.css') && !ct.includes('css')) return false;
  if (url.pathname.endsWith('.json') && !ct.includes('json')) return false;
  return true;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API calls or auth/manifest/SW files
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/manifest.json' ||
    url.pathname === '/service-worker.js'
  ) {
    return;
  }

  // Never substitute index.html for /login or /register navigation requests
  if (
    url.pathname === '/login' ||
    url.pathname === '/login.html' ||
    url.pathname === '/register' ||
    url.pathname === '/register.html'
  ) {
    event.respondWith(
      fetch(request).catch(() => caches.match(request))
    );
    return;
  }

  // App shell & static assets: network-first with safe validated cache fallback
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (isCacheableAsset(url, res)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return res;
      })
      .catch(() => caches.match(request))
  );
});
