const cacheName = 'ocm-v1'
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(['/', '/gt3.webp', '/silver.webp', '/wheels.webp', '/mark.svg']))
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (
    u.origin !== location.origin ||
    e.request.method !== 'GET' ||
    u.search ||
    !(u.pathname === '/' || u.pathname.startsWith('/assets/') || /\.(webp|svg|png)$/.test(u.pathname))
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
