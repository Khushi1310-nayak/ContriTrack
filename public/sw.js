// ContriTrack Service Worker - Network-First Strategy
// Guarantees immediate delivery of new deployments while preserving offline fallback capability.

const CACHE_VERSION = 'contritrack-v2.2.0';
const STATIC_CACHE = `contritrack-static-${CACHE_VERSION}`;
const DYNAMIC_CACHE = `contritrack-dynamic-${CACHE_VERSION}`;

const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/manifest.webmanifest',
  '/api/icon?size=192',
  '/api/icon?size=512'
];

self.addEventListener('install', (event) => {
  // Force active immediately on new deployments
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      // Cache each asset independently so a single missing/failed asset
      // cannot break the entire ServiceWorker installation.
      return Promise.all(
        STATIC_ASSETS.map((url) =>
          fetch(url).then((response) => {
            if (response.ok) {
              return cache.put(url, response);
            }
          }).catch(() => {
            // Non-fatal: one asset unavailable won't abort SW activation.
          })
        )
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      // Purge all old and stale caches from previous builds
      caches.keys().then((keys) => {
        return Promise.all(
          keys.map((key) => {
            if (key !== STATIC_CACHE && key !== DYNAMIC_CACHE) {
              return caches.delete(key);
            }
          })
        );
      })
    ])
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET requests and external domains (Firebase, Supabase, GitHub, Sentry)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  const publicPagePrefixes = ['/docs', '/hubs', '/careers', '/feedback', '/verify', '/privacy', '/delete-account'];
  const isPublicPage = url.pathname === '/' || publicPagePrefixes.some((prefix) => (
    url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)
  ));

  // Cache public pages only; authenticated routes must never be stored offline.
  if (event.request.mode === 'navigate' && isPublicPage) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(DYNAMIC_CACHE).then((cache) => cache.put(event.request, responseToCache));
          }
          return networkResponse;
        })
        .catch(async () => {
          // Fallback to offline cache ONLY when completely disconnected
          const cachedResponse = await caches.match(event.request);
          if (cachedResponse) return cachedResponse;
          return caches.match('/');
        })
    );
    return;
  }

  // 2. Next.js Static JS/CSS Bundles (Network-First)
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, responseToCache));
          }
          return networkResponse;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // 3. Static Media Assets (Images, SVGs, Fonts - Stale While Revalidate)
  if (url.pathname.match(/\.(png|jpg|jpeg|svg|webp|woff2|ico)$/)) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        const fetchPromise = fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(event.request, responseToCache));
          }
          return networkResponse;
        }).catch(() => null);

        return cachedResponse || fetchPromise;
      })
    );
    return;
  }
});

// Web Push Notification Event Listener
self.addEventListener('push', (event) => {
  let payload = {
    title: 'ContriTrack Alert',
    body: 'You have a new workspace update.',
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    data: { url: '/dashboard' }
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        ...payload,
        ...parsed,
        data: { url: parsed?.data?.url || '/dashboard', ...parsed?.data }
      };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      badge: payload.badge,
      data: payload.data
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/dashboard';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
