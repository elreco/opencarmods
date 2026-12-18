const cacheName = 'ocm-v1'
const buildAssets = []
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) =>
        c.addAll([
          '/',
          '/gt3.webp',
          '/styles.webp',
          '/silver.webp',
          '/wheels.webp',
          '/mark.svg',
          '/icon-192.png',
          '/icon-512.png',
          '/app.webmanifest',
          ...buildAssets,
        ]),
      )
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key !== cacheName && /^ocm-v1(-[a-f0-9]+)?$/.test(key)) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (
    u.origin !== location.origin ||
    e.request.method !== 'GET' ||
    u.search ||
    !(
      u.pathname === '/app.webmanifest' ||
      u.pathname === '/' ||
      u.pathname.startsWith('/assets/') ||
      u.pathname.startsWith('/cabin/') ||
      u.pathname.startsWith('/car-segmentation/') ||
      /\.(webp|svg|png)$/.test(u.pathname)
    )
  )
    return
  e.respondWith(
    fetch(e.request)
      .then(async (r) => {
        if (r.ok) await (await caches.open(cacheName)).put(e.request, r.clone()).catch(() => {})
        return r
      })
      .catch(() => caches.match(e.request)),
  )
})
