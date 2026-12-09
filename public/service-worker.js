const FALLBACK_ICON = '/icons/bytesaver-192.png'
const SPLASH_CACHE = 'bytesaver-splash-v1'
const SPLASH_ASSETS = [
  '/animations/bytesaver-splash.json',
  '/i/bd82ee8fd9790867ff9dc89af3a6cd5fd6ae4260.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SPLASH_CACHE)
    await cache.addAll(SPLASH_ASSETS)
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const requestUrl = new URL(event.request.url)
  if (requestUrl.origin !== self.location.origin || !SPLASH_ASSETS.includes(requestUrl.pathname)) return

  event.respondWith((async () => {
    const cache = await caches.open(SPLASH_CACHE)
    return (await cache.match(event.request)) || fetch(event.request)
  })())
})

self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data?.json() || {}
  } catch {
    payload = { message: event.data?.text() || 'There is an update to your ByteSaver transaction.' }
  }

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    if (windows.some((client) => client.focused && client.visibilityState === 'visible')) return
    return self.registration.showNotification(payload.title || 'ByteSaver update', {
      body: payload.message || 'There is an update to your reservation.',
      icon: FALLBACK_ICON,
      badge: FALLBACK_ICON,
      tag: payload.tag || `reservation-${payload.reservation_id || Date.now()}`,
      data: { url: payload.url || '/reservations' },
    })
  })())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const destination = new URL(event.notification.data?.url || '/reservations', self.location.origin).href
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const client of windows) {
      if (new URL(client.url).origin === self.location.origin) {
        await client.navigate(destination)
        return client.focus()
      }
    }
    return self.clients.openWindow(destination)
  })())
})
