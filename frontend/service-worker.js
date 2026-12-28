/**
 * DHANYA Service Worker — Offline App Shell Cache (Network-first for API)
 */
const CACHE_NAME = 'dhanya-shell-v3';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/login.html',
  '/register.html',
  '/manifest.json',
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
  '/js/app.js',
  '/js/config.js',
  '/js/router.js',
  '/js/api.js',
  '/js/auth.js',
  '/js/state.js',
  '/js/theme-manager.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Always network-first for API calls — never fabricate or silently drop data
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          JSON.stringify({ status: 503, error: 'Offline', message: 'You are currently offline. Your changes were not discarded — reconnect and try again.' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );
    return;
  }

  // App shell: network-first with cache fallback for freshness + offline launch
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return res;
      })
      .catch(() => caches.match(request).then((hit) => hit || caches.match('/index.html')))
  );
});
