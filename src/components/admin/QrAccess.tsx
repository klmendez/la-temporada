import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { sitePath } from '../../lib/sitePath'
import BrebProvider from './BrebProvider'
import BrebReceive from './BrebReceive'
import { useBreb } from './brebContext'
import './BrebNotices.css'

function QrScreen() {
  const alerts = useBreb()
  return <main className="qr-access-screen">
    <header className="qr-access-header">
      <img src={sitePath('temporada/logo-completo.webp')} alt="La Temporada" />
      <button className="panel-secondary" onClick={() => void supabase?.auth.signOut({ scope: 'local' })}>Salir</button>
    </header>
    <BrebReceive />
    <details className="breb-preferences">
      <summary>Avisos de sonido y voz</summary>
      <div className="breb-audio-controls">
        <button type="button" className="panel-secondary" onClick={() => window.dispatchEvent(new Event('breb-push-settings'))}>Avisos con pantalla bloqueada</button>
        <button className="panel-secondary" aria-pressed={alerts?.soundEnabled} onClick={() => void alerts?.toggleSound()}>Sonido</button>
        <button className="panel-secondary" aria-pressed={alerts?.voiceEnabled} disabled={!alerts?.canSpeak} onClick={() => alerts?.toggleVoice()}>Voz</button>
        {alerts?.retry && <button className="panel-secondary" onClick={alerts.retryAudio}>Escuchar aviso pendiente</button>}
      </div>
      {alerts?.audioError && <p role="status">{alerts.audioError}</p>}
    </details>
  </main>
}

export default function QrAccess() {
  const [allowed, setAllowed] = useState(false)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [username, setUsername] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let active = true
    async function validate() {
      const { data: session } = await supabase!.auth.getSession()
      const result = session.session ? await supabase!.rpc('is_breb_qr_user') : null
      if (active) { setAllowed(result?.data === true && !result.error); setLoading(false) }
    }
    void validate()
    const { data } = supabase.auth.onAuthStateChange(() => { window.setTimeout(() => void validate(), 0) })
    return () => { active = false; data.subscription.unsubscribe() }
  }, [])

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    setBusy(true)
    setError('')
    if (username.trim().toLowerCase() !== 'qr1') {
      setError('Usuario o PIN incorrecto.')
      setBusy(false)
      return
    }
    const result = await supabase.auth.signInWithPassword({ email: 'qr1@qr.la-temporada.invalid', password: pin })
    if (result.error) setError('Usuario o PIN incorrecto.')
    setPin('')
    setBusy(false)
  }

  if (loading) return <p role="status">Preparando acceso…</p>
  if (allowed) return <BrebProvider><QrScreen /></BrebProvider>
  return <main className="nonitas-login"><div className="nonitas-login-card">
    <header><img src={sitePath('temporada/logo.webp')} alt="" /><h1>Acceso al QR</h1></header>
    <form onSubmit={event => void login(event)}>
      <label className="panel-field">Usuario<input required autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} /></label>
      <label className="panel-field">PIN<input required type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={event => setPin(event.target.value)} /></label>
      {error && <p className="panel-alert" data-kind="error" role="alert">{error}</p>}
      <button className="panel-primary" disabled={busy || !supabase}>Entrar</button>
    </form>
  </div></main>
}
