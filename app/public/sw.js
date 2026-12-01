// Groh!:s service worker. Gör två saker: visar samlade påminnelser och öppnar
// appen när man trycker på dem. Den sparar ingenting i cache, så appen är
// alltid den senaste versionen.

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('push', event => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { body: event.data?.text() } }
  event.waitUntil(self.registration.showNotification(data.title || 'Groh!', {
    body: data.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    lang: 'sv',
    tag: 'groh-paminnelse',   // en ny påminnelse ersätter den gamla
    data: { url: data.url || '/' },
  }))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = event.notification.data?.url || '/'
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const existing = open.find(c => new URL(c.url).origin === self.location.origin)
    if (existing) return existing.focus()
    return self.clients.openWindow(url)
  })())
})
