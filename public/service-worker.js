const FALLBACK_ICON = '/icons/bytesaver-192.png'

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
