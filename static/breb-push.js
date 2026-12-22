// El servidor envía una señal vacía. Los datos personales del pago se consultan en el panel.
const config = new URL(self.location.href).searchParams
const admin = new URL('admin/', self.registration.scope)

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

// Android puede conservar una ventana marcada como visible al bloquearse.
// Solo se silencia el segundo tono si el panel activo ya reprodujo ese pago.
async function foregroundAudio() {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  const panel = windows.find(w => w.focused && w.visibilityState === 'visible' &&
    (w.url.split('?')[0] === admin.href.slice(0, -1) || w.url.startsWith(admin.href)))
  if (!panel) return null
  return new Promise(resolve => {
    const channel = new MessageChannel()
    const finish = id => {
      clearTimeout(timer)
      channel.port1.close()
      resolve(id)
    }
    const timer = setTimeout(() => finish(null), 250)
    channel.port1.onmessage = event => finish(event.data)
    panel.postMessage({ type: 'breb-audio' }, [channel.port2])
  })
}

async function rpc(name, body) {
  const response = await fetch(config.get('db') + '/rest/v1/rpc/' + name, {
    method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
    headers: { apikey: config.get('api'), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw Error('No se pudo consultar el aviso.')
  return response.status === 204 ? null : response.json()
}

async function receive() {
  const subscription = await self.registration.pushManager.getSubscription()
  if (!subscription) return
  const options = { icon: new URL('temporada/icono.png', self.registration.scope).href }
  let tickets
  try {
    tickets = await rpc('read_breb_push', { p_endpoint: subscription.endpoint })
  } catch {
    await self.registration.showNotification('La Temporada', { ...options, body: 'Abre el panel para consultar tus avisos.', tag: 'breb-conexion' })
    return
  }
  const played = tickets.some(item => item.payment) ? await foregroundAudio().catch(() => null) : null
  for (const item of tickets) {
    const silent = Boolean(item.payment && played && item.notice === played)
    await self.registration.showNotification(item.payment ? 'Transacción verificada' : 'Aviso de prueba de La Temporada', {
      ...options, body: item.payment ? 'La Temporada recibió un pago Bre-B.' : 'Este equipo puede recibir avisos Bre-B.',
      tag: 'breb-' + item.ticket, silent, data: { qr: item.qr },
      ...(!silent && { vibrate: [200, 100, 200] }),
    })
  }
  if (tickets.length) await rpc('ack_breb_push', { p_endpoint: subscription.endpoint, p_tickets: tickets.map(t => t.ticket) })
}

// Evita que dos señales simultáneas muestren el mismo lote antes de confirmar su lectura.
let processing = Promise.resolve()
self.addEventListener('push', event => {
  processing = processing.catch(() => {}).then(receive)
  event.waitUntil(processing)
})
self.addEventListener('pushsubscriptionchange', event => {
  if (!event.oldSubscription) return
  event.waitUntil((async () => {
    const renewed = event.newSubscription || await self.registration.pushManager.subscribe(event.oldSubscription.options)
    await rpc('renew_breb_push', { p_old: event.oldSubscription.endpoint, p_new: renewed.endpoint })
  })())
})
self.addEventListener('notificationclick', event => {
  event.notification.close()
  const target = event.notification.data?.qr ? new URL('qr/', admin) : new URL('?seccion=breb', admin)
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = windows.find(w => new URL(w.url).pathname.replace(/\/$/, '') === target.pathname.replace(/\/$/, ''))
    if (open) return open.focus()
    return self.clients.openWindow(target.href)
  })())
})
