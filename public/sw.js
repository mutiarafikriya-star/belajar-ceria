/* Service worker Belajar Ceria.
 * Hanya didaftarkan ketika akun berstatus Premium (lihat src/lib/offline.js),
 * sehingga akses offline memang khusus pengguna yang sudah berbayar.
 */

const CACHE_PREFIX = 'belajar-ceria';
const CACHE_NAME = `${CACHE_PREFIX}-v1`;
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Jangan gagalkan instalasi bila salah satu berkas tidak tersedia.
      await Promise.all(APP_SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

/** Menyimpan daftar berkas aplikasi agar tersedia saat offline. */
async function warmCache(urls) {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(
    urls.map(async (url) => {
      try {
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (response && (response.ok || response.type === 'opaque')) await cache.put(url, response.clone());
      } catch (error) {
        /* berkas opsional: abaikan bila gagal */
      }
    }),
  );
}

async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: false });
  if (cached) {
    // Segarkan di latar belakang supaya versi berikutnya tetap terbaru.
    fetch(request)
      .then((response) => (response && response.ok ? caches.open(CACHE_NAME).then((cache) => cache.put(request, response)) : null))
      .catch(() => {});
    return cached;
  }
  const response = await fetch(request);
  if (response && (response.ok || response.type === 'opaque')) {
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    // Navigasi apa pun saat offline tetap membuka aplikasi (SPA).
    if (request.mode === 'navigate') {
      const shell = await caches.match('/index.html');
      if (shell) return shell;
      const root = await caches.match('/');
      if (root) return root;
    }
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!['http:', 'https:'].includes(url.protocol)) return;

  // Hanya berkas milik aplikasi + font Google yang disimpan.
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !isFont) return;

  // Jangan cache permintaan Supabase/real-time.
  if (url.hostname.endsWith('supabase.co') || url.pathname.startsWith('/rest/') || url.pathname.startsWith('/auth/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(cacheFirst(request));
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'WARM_CACHE' && Array.isArray(data.urls)) {
    event.waitUntil(warmCache(data.urls));
  }
  if (data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      (async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX)).map((key) => caches.delete(key)));
      })(),
    );
  }
});
