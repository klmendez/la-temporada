import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { sitePath } from '../../lib/sitePath'
import { brebFields, brebPhrase, paymentTime, type BrebAnnouncement, type BrebNotice } from './brebData'

const recentWindow = 10 * 60_000
const pendingKey = 'temporada-breb-pending-verified-id'
const soundKey = 'temporada-breb-sound'
const voiceKey = 'temporada-breb-voice'

function preference(key: string, fallback = false) {
  try {
    const saved = localStorage.getItem(key)
    return saved === null ? fallback : saved === 'on'
  } catch { return fallback }
}

function savePreference(key: string, enabled: boolean) {
  try { localStorage.setItem(key, enabled ? 'on' : 'off') } catch { /* Sigue disponible durante esta sesión. */ }
}

function savePending(id: number | null) {
  try {
    if (id === null) sessionStorage.removeItem(pendingKey)
    else sessionStorage.setItem(pendingKey, String(id))
  } catch { /* Sigue disponible durante esta sesión. */ }
}

function playVoice(text: string) {
  return new Promise<void>((resolve, reject) => {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'es-CO'
    utterance.onend = () => resolve()
    utterance.onerror = () => reject(new Error('No se pudo reproducir la lectura en voz alta.'))
    window.speechSynthesis.speak(utterance)
  })
}

export function useBrebAlerts(offline: boolean) {
  const [latest, setLatest] = useState<BrebNotice | null>(null)
  const [lastPayment, setLastPayment] = useState<BrebNotice | null>(null)
  const [queue, setQueue] = useState<BrebNotice[]>([])
  const [revision, setRevision] = useState(0)
  const [sourceError, setSourceError] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(() => preference(soundKey, true))
  const [voiceEnabled, setVoiceEnabled] = useState(() => preference(voiceKey, true))
  const [ready, setReady] = useState(false)
  const [audioError, setAudioError] = useState('')
  const [retry, setRetry] = useState<BrebAnnouncement | null>(null)
  const seen = useRef(new Set<number>())
  const initialized = useRef(false)
  const lastHead = useRef<string | null>(null)
  const preferSound = useRef(soundEnabled)
  const preferVoice = useRef(voiceEnabled)
  const audio = useRef<HTMLAudioElement | null>(null)
  const busy = useRef(false)
  const claiming = useRef(false)
  const announcedId = useRef<number | null>(null)
  const visibleId = queue[0]?.id
  const canSpeak = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
  const dismiss = useCallback(() => setQueue(previous => previous.slice(1)), [])

  useEffect(() => {
    const db = supabase
    if (!db || offline) return
    let active = true
    let requesting = false
    async function requestCheck() {
      if (!active || requesting || document.visibilityState !== 'visible') return
      requesting = true
      try { await db!.rpc('request_breb_check') }
      catch { /* La revisión programada sigue activa. */ }
      finally { requesting = false }
    }
    void requestCheck()
    const timer = window.setInterval(requestCheck, 10_000)
    document.addEventListener('visibilitychange', requestCheck)
    return () => {
      active = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', requestCheck)
    }
  }, [offline])

  useEffect(() => {
    const db = supabase
    if (!db || offline) return
    let active = true
    let loading = false
    let refreshAgain = false
    let reloadHistory = false
    const started = Date.now()
    const refresh = async (historyChanged = false) => {
      if (!active) return
      reloadHistory ||= historyChanged
      if (loading) { refreshAgain = true; return }
      loading = true
      const historyUpdate = reloadHistory
      reloadHistory = false
      try {
        const since = Date.now() - recentWindow
        const [head, recent] = await Promise.all([
          db.from('breb_notices').select(brebFields).order('id', { ascending: false }).limit(1),
          db.from('breb_notices').select(brebFields).not('bank_source', 'is', null)
            .is('rechecked_at', null)
            .gte('recorded_at', new Date(since).toISOString()).order('id', { ascending: false }).limit(100),
        ])
        if (head.error || recent.error) throw head.error ?? recent.error
        if (!active) return
        const rows = (recent.data as BrebNotice[]).reverse()
        const incoming = rows.filter(notice => notice.bank_source && !seen.current.has(notice.id)
          && Date.parse(paymentTime(notice)) >= since
          && (initialized.current || Date.parse(notice.recorded_at ?? '') >= started))
        seen.current = new Set(rows.map(({ id }) => id))
        initialized.current = true
        const newest = (head.data[0] as BrebNotice | undefined) ?? null
        const newestId = newest ? `${newest.id}:${newest.bank_source ?? ''}` : null
        setLatest(newest)
        if (incoming.length) {
          setLastPayment(incoming.at(-1) ?? null)
          setQueue(previous => [...previous, ...incoming])
        }
        if (historyUpdate || incoming.length || newestId !== lastHead.current) setRevision(value => value + 1)
        lastHead.current = newestId
        setSourceError(false)
      } catch {
        if (active) { reloadHistory ||= historyUpdate; setSourceError(true) }
      } finally {
        loading = false
        if (refreshAgain) { refreshAgain = false; void refresh() }
      }
    }
    const fetchLatest = () => void refresh()
    const channel = db.channel('breb-payments', { config: { private: true } })
      .on('broadcast', { event: 'payment' }, () => void refresh())
      .on('broadcast', { event: 'history' }, () => void refresh(true))
      .subscribe(status => { if (status === 'SUBSCRIBED') void refresh() })
    void refresh()
    const interval = window.setInterval(fetchLatest, 8000)
    window.addEventListener('focus', fetchLatest)
    return () => {
      active = false
      window.clearInterval(interval)
      window.removeEventListener('focus', fetchLatest)
      void db.removeChannel(channel)
    }
  }, [offline])

  const accessSound = useCallback(() => {
    audio.current ??= new Audio(sitePath('audio/notificacion-pedido.mp3'))
    return audio.current
  }, [])

  useEffect(() => {
    if (ready || (!soundEnabled && !voiceEnabled)) return
    const activate = () => {
      if (preferSound.current) {
        const beep = accessSound()
        beep.muted = true
        void beep.play().then(() => { beep.pause(); beep.currentTime = 0; beep.muted = false }).catch(() => { beep.muted = false })
      }
      setReady(true)
    }
    window.addEventListener('pointerdown', activate, { once: true })
    window.addEventListener('keydown', activate, { once: true })
    if (navigator.userActivation?.hasBeenActive) activate()
    return () => {
      window.removeEventListener('pointerdown', activate)
      window.removeEventListener('keydown', activate)
    }
  }, [accessSound, ready, soundEnabled, voiceEnabled])

  const playClaimed = useCallback(async (notice: BrebAnnouncement) => {
    if (busy.current) return
    busy.current = true
    announcedId.current = notice.id
    setRetry(null)
    setAudioError('')
    let played = false
    try {
      if (preferSound.current) {
        try {
          const beep = accessSound()
          beep.currentTime = 0
          await beep.play()
          played = true
        } catch { setAudioError('El navegador bloqueó el sonido del aviso.') }
      }
      if (preferVoice.current && canSpeak) {
        try { await playVoice(brebPhrase(notice)); played = true }
        catch { setAudioError('El navegador no pudo leer el aviso en voz alta.') }
      }
      if (played) savePending(null)
      else setRetry(notice)
    } finally { busy.current = false }
  }, [accessSound, canSpeak])

  useEffect(() => {
    const db = supabase
    if (!db || offline || !ready || (!soundEnabled && !voiceEnabled) || retry) return
    let active = true
    const announce = async () => {
      // Si llegan varios abonos juntos, espera a que aparezca el siguiente antes de leerlo.
      if (claiming.current || busy.current || visibleId === announcedId.current) return
      if (canSpeak && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) return
      claiming.current = true
      try {
        let pending = 0
        try { pending = Number(sessionStorage.getItem(pendingKey)) } catch { /* Sigue disponible durante esta sesión. */ }
        if (pending) {
          const { data, error } = await db.from('breb_notices').select('id,payer,amount')
            .eq('id', pending).not('bank_source', 'is', null).maybeSingle()
          if (error) throw error
          if (!active) return
          if (data) { await playClaimed(data as BrebAnnouncement); return }
          savePending(null)
        }
        const { data, error } = await db.rpc('claim_breb_verified_announcement')
        if (error) throw error
        const notice = (data as BrebAnnouncement[] | null)?.[0]
        if (notice) {
          savePending(notice.id)
          if (active) await playClaimed(notice)
        }
      } catch {
        if (active) setAudioError('No pudimos consultar los avisos de audio. Reintentando…')
      } finally { claiming.current = false }
    }
    void announce()
    const timer = window.setInterval(announce, 3000)
    return () => { active = false; window.clearInterval(timer) }
  }, [canSpeak, offline, playClaimed, ready, retry, soundEnabled, visibleId, voiceEnabled])

  async function toggleSound() {
    const enabled = !preferSound.current
    preferSound.current = enabled
    setSoundEnabled(enabled)
    savePreference(soundKey, enabled)
    setReady(true)
    setAudioError('')
    if (enabled) {
      const beep = accessSound()
      try { beep.currentTime = 0; await beep.play() }
      catch { setAudioError('No se pudo activar el sonido en este navegador.') }
    } else audio.current?.pause()
  }

  function toggleVoice() {
    const enabled = !preferVoice.current
    preferVoice.current = enabled
    setVoiceEnabled(enabled)
    savePreference(voiceKey, enabled)
    setReady(true)
    setAudioError('')
    if (!enabled && canSpeak) window.speechSynthesis.cancel()
  }

  function replayLatest() {
    if (!latest || !canSpeak) return
    setAudioError('')
    void playVoice(brebPhrase(latest, Boolean(latest.bank_source))).catch(() => setAudioError('El navegador no pudo leer el aviso en voz alta.'))
  }

  return {
    latest, lastPayment, queue, dismiss, revision,
    sourceError: sourceError || !supabase, soundEnabled, voiceEnabled, canSpeak, ready, audioError, retry,
    toggleSound, toggleVoice, replayLatest, retryAudio: () => { if (retry) void playClaimed(retry) },
  }
}
