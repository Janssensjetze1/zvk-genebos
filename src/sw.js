import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching'
import { ONDERHOUD } from './onderhoud'

// Workbox injects the precache manifest here at build time
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

// Bij onderhoud meteen overnemen en open schermen herladen, zodat niemand op
// een oude versie blijft hangen die de database niet meer bereikt
if (ONDERHOUD) {
  self.addEventListener('install', () => self.skipWaiting())
  self.addEventListener('activate', event => {
    event.waitUntil((async () => {
      await self.clients.claim()
      const vensters = await self.clients.matchAll({ type: 'window' })
      // Niet op wachten: het herladen wacht zelf tot deze activatie klaar is
      vensters.forEach(v => { v.navigate(v.url).catch(() => {}) })
    })())
  })
}

// ── Push notificaties ─────────────────────────────────────────────────────────
self.addEventListener('push', event => {
  let data = {}
  try { data = event.data?.json() ?? {} } catch { data = { title: event.data?.text() } }

  const title = data.title ?? 'ZVK Genebos'
  const options = {
    body:    data.body  ?? '',
    icon:    '/logo.png',
    badge:   '/logo.png',
    tag:     data.tag   ?? 'zvk-push',
    data:    { url: data.url ?? '/app' },
    vibrate: [100, 50, 100],
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

// ── Notificatie klik ──────────────────────────────────────────────────────────
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const url = event.notification.data?.url ?? '/app'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      // Breng een open venster naar voren als dat bestaat
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(url)
          return client.focus()
        }
      }
      // Anders: open nieuw venster
      if (clients.openWindow) return clients.openWindow(url)
    })
  )
})
