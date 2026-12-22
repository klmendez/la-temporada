const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const { test } = require('node:test')
const vm = require('node:vm')

const worker = readFileSync(path.join(__dirname, '../../static/breb-push.js'), 'utf8')

async function notification({ focused = true, played = null, payment = true }) {
  const scope = 'https://example.test/la-temporada/'
  const windowClient = {
    url: scope + 'admin/qr/', visibilityState: 'visible', focused,
    postMessage(_, [port]) { port.postMessage(played) },
  }
  const notifications = []
  const self = {
    location: new URL('breb-push.js?db=https://example.test', scope),
    addEventListener() {},
    clients: { matchAll: async () => [windowClient] },
    registration: {
      scope,
      pushManager: { getSubscription: async () => ({ endpoint: 'test' }) },
      showNotification: async (title, options) => notifications.push({ title, ...options }),
    },
  }
  const fetch = async url => {
    if (url.endsWith('/ack_breb_push')) return { ok: true, status: 204 }
    return { ok: true, json: async () => [{ ticket: '1', notice: payment ? '42' : null, payment, qr: true }] }
  }
  await vm.runInNewContext(worker + '\nreceive()', { self, URL, MessageChannel, setTimeout, clearTimeout, fetch })
  assert.equal(notifications.length, 1)
  return notifications[0]
}

test('una ventana que sigue marcada como visible al bloquearse permite sonido y vibración', async () => {
  const alert = await notification({ focused: false, played: '42' })
  assert.equal(alert.silent, false)
  assert.ok(alert.vibrate.length)
})

test('solo se silencia el aviso que el panel activo ya reprodujo', async () => {
  assert.equal((await notification({})).silent, false)
  assert.equal((await notification({ played: '41' })).silent, false)
  const played = await notification({ played: '42' })
  assert.equal(played.silent, true)
  assert.equal(played.vibrate, undefined)
})

test('la prueba siempre solicita sonido y se identifica como prueba', async () => {
  const alert = await notification({ payment: false })
  assert.equal(alert.silent, false)
  assert.match(alert.title, /prueba/)
})
