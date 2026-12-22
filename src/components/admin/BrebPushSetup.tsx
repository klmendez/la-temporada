import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { sitePath } from '../../lib/sitePath'
import AdminDialog from './AdminDialog'

const supported = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window
const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const android = /Android/i.test(navigator.userAgent)
const installFirst = appleMobile && !window.matchMedia('(display-mode: standalone)').matches && !(navigator as Navigator & { standalone?: boolean }).standalone
const qr = () => /\/admin\/qr\/?$/.test(location.pathname)

async function prepare() {
  const worker = new URL(sitePath('breb-push.js'), location.origin)
  worker.searchParams.set('db', import.meta.env.VITE_SUPABASE_URL.trim())
  worker.searchParams.set('api', (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY).trim())
  const [key] = await Promise.all([
    supabase!.rpc('breb_push_key'),
    navigator.serviceWorker.register(worker),
  ])
  if (key.error || !key.data) throw Error('configuration')
  const registration = await navigator.serviceWorker.ready
  const base64 = key.data.replace(/-/g, '+').replace(/_/g, '/')
  return { registration, applicationServerKey: Uint8Array.from(atob(base64), c => c.charCodeAt(0)) }
}

export default function BrebPushSetup({ suspended }: { suspended: boolean }) {
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [active, setActive] = useState(false)
  const [error, setError] = useState('')
  const [tested, setTested] = useState(false)
  const [permission, setPermission] = useState(() => supported ? Notification.permission : 'default')
  const setup = useRef<Awaited<ReturnType<typeof prepare>> | null>(null)
  const dismissed = useRef(false)
  const activating = useRef(false)
  const close = () => { dismissed.current = true; setOpen(false) }
  const save = useCallback(async (test: boolean, granted?: PushSubscription) => {
    const current = setup.current
    if (!current) throw Error('configuration')
    const manager = current.registration.pushManager
    const subscription = granted ?? await manager.getSubscription() ?? await manager.subscribe({
      userVisibleOnly: true, applicationServerKey: current.applicationServerKey,
    })
    const { error } = await supabase!.rpc('register_breb_push', { p_endpoint: subscription.endpoint, p_qr: qr(), p_test: test })
    if (error) throw error
  }, [])

  useEffect(() => {
    let mounted = true
    let preparing = false
    const expose = () => { setOpen(true); setTested(false) }
    async function sync() {
      if (preparing || document.hidden || activating.current) return
      preparing = true
      try {
        if (!supported || installFirst) {
          if (installFirst && !dismissed.current) setOpen(true)
          return
        }
        setup.current ??= await prepare()
        if (!mounted) return
        setReady(true)
        setPermission(Notification.permission)
        setError('')
        if (Notification.permission === 'granted') {
          await save(false)
          if (mounted) { setActive(true); setError('') }
        } else {
          setActive(false)
          if (!dismissed.current) setOpen(true)
        }
      } catch {
        if (mounted) { setActive(false); setError('No se pudo conectar este equipo. Comprueba la conexión y vuelve a intentar.'); if (!dismissed.current) setOpen(true) }
      } finally { preparing = false }
    }
    void sync()
    window.addEventListener('breb-push-settings', expose)
    window.addEventListener('online', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      mounted = false
      window.removeEventListener('breb-push-settings', expose)
      window.removeEventListener('online', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [save])

  async function activate() {
    if (activating.current) return
    activating.current = true
    setBusy(true)
    setError('')
    try {
      if (!setup.current) {
        setup.current = await prepare()
        setReady(true)
        return
      }
      if (Notification.permission === 'default' && !appleMobile) {
        const decision = await Notification.requestPermission()
        setPermission(decision)
        if (decision === 'denied') return
        if (decision !== 'granted') {
          setError('Toca Activar y elige Permitir para recibir avisos.')
          return
        }
      }
      // Safari requiere iniciar la suscripción directamente desde el toque de la trabajadora.
      const { registration, applicationServerKey } = setup.current
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })
      await save(true, subscription)
      setActive(true)
      setTested(true)
    } catch (reason) {
      const limited = reason && typeof reason === 'object' && 'code' in reason && reason.code === 'PT429'
      setError(limited ? 'Espera 30 segundos entre pruebas.'
        : Notification.permission === 'denied' ? ''
        : Notification.permission === 'default' ? 'Puedes activar el permiso cuando quieras.'
        : 'No pudimos registrar el equipo. Comprueba la conexión y vuelve a intentar.')
    } finally {
      activating.current = false
      setPermission(Notification.permission)
      setBusy(false)
    }
  }

  if (!open || suspended) return null
  const blocked = supported && permission === 'denied'
  return <AdminDialog title="Avisos de pagos en este equipo" close={close}>
    <div className="breb-push-setup">
      <h2>{tested && !blocked ? 'Bloquea la pantalla ahora' : 'Avisos con pantalla bloqueada'}</h2>
      <p role="status">{installFirst ? 'En Safari, toca Compartir y Agregar a inicio. Abre La Temporada desde ese ícono e inicia sesión para activar los avisos.'
        : !supported ? 'Este navegador no admite avisos con la pantalla bloqueada.'
        : blocked && android ? 'En Chrome, toca el ícono junto a la dirección. En Permisos, activa Notificaciones y vuelve aquí.'
        : blocked ? 'Permite las notificaciones de La Temporada en los ajustes del navegador o del dispositivo.'
        : tested ? 'Aviso de prueba solicitado. Tienes 12 segundos para bloquear el celular. El aviso puede tardar algo más de un minuto.'
        : active ? 'Este equipo tiene permiso para recibir avisos. Prueba el tono de notificación de tu celular.'
        : 'Activa las notificaciones y elige Permitir. Te enviaremos un aviso de prueba para comprobar el sonido.'}</p>
      {android && supported && !blocked && (active || tested) && <p className="panel-note">
        <strong>¿Llegó sin sonido?</strong> Mantén pulsado el aviso, elige Alertas o Predeterminada y selecciona un tono en Sonido. Revisa el volumen de notificaciones y el modo No molestar.
      </p>}
      {error && <p role="status">{error}</p>}
      {supported && !installFirst && !blocked && !tested && <button type="button" className="panel-primary" disabled={busy || (!ready && !error)} onClick={() => void activate()}>
        {busy ? 'Conectando…' : !ready ? 'Reintentar conexión' : active ? 'Probar sonido al bloquear' : 'Activar avisos en este equipo'}
      </button>}
      <button type="button" className="panel-secondary" onClick={close}>{active || installFirst || blocked || !supported ? 'Entendido' : 'Ahora no'}</button>
    </div>
  </AdminDialog>
}
