import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { CheckCircle2, History, RotateCcw, ScanLine, Speech, Volume2, X } from 'lucide-react'
import AdminDialog from './AdminDialog'
import BrebHistory from './BrebHistory'
import BrebReceive from './BrebReceive'
import { brebBank, brebDateTime, brebMoney, brebOwner, paymentTime, type BrebNotice } from './brebData'
import { useBreb } from './brebContext'
import { sitePath } from '../../lib/sitePath'
import './BrebNotices.css'

const receivePath = '/admin?seccion=breb'
const historyPath = receivePath + '&vista=historial'

export function BrebCelebration({ notice, dismiss, hasNext }: {
  notice: BrebNotice
  dismiss: () => void
  hasNext: boolean
}) {
  const [compact, setCompact] = useState(false)
  const [focused, setFocused] = useState(false)
  const location = useLocation()
  const bank = brebBank(notice)
  const amount = brebMoney(notice.amount)

  useEffect(() => {
    if (compact && hasNext) dismiss()
  }, [compact, hasNext, dismiss])

  useEffect(() => {
    if (compact && focused) return
    let timer: number
    function schedule() {
      window.clearTimeout(timer)
      if (document.hidden) return
      timer = window.setTimeout(() => {
        if (compact) dismiss()
        else setCompact(true)
      }, compact ? 15_000 : 8_000)
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [compact, focused, dismiss])

  const close = () => hasNext ? dismiss() : setCompact(true)
  const body = (
    <div className="breb-celebration-body">
      {compact
        ? <img className="breb-celebration-logo" src={sitePath('temporada/logo.webp')} width="152" height="160" alt="" />
        : <img className="breb-full-logo" src={sitePath('temporada/logo-completo.webp')} width="320" height="191" alt="La Temporada" />}
      <div role="status" aria-atomic="true" className="breb-celebration-copy">
        <p className="breb-celebration-kicker">{!compact && <CheckCircle2 aria-hidden />} Transacción confirmada</p>
        <p className="breb-celebration-owner"><b>{brebOwner}</b>, te hicieron un pago por valor de</p>
        <strong className="breb-celebration-amount" data-long={amount.length > 12}>{amount}</strong>
        {notice.payer && <p className="breb-celebration-payer">de <b>{notice.payer}</b></p>}
        <p className="breb-celebration-meta">
          {bank ? `${notice.operation_at ? 'Pago por' : 'Aviso de'} ${bank} · ` : ''}
          <time dateTime={paymentTime(notice)}>{brebDateTime(paymentTime(notice))}</time>
          {notice.bank_reference && <span>Ref. {notice.bank_reference}</span>}
        </p>
      </div>
    </div>
  )

  if (!compact) return <AdminDialog title="Transacción confirmada" close={close}>
    <section className="breb-celebration" data-phase="full">
      {body}
      <button type="button" className="breb-celebration-continue" onClick={close}>{hasNext ? 'Siguiente pago' : 'Continuar'}</button>
    </section>
  </AdminDialog>

  return <aside className="breb-celebration" data-phase="toast"
    onFocusCapture={() => setFocused(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
    {body}
    <div className="breb-celebration-actions">
      {!location.pathname.startsWith('/admin/qr') && <Link to={historyPath} onClick={dismiss}>Ver historial</Link>}
      <button type="button" onClick={dismiss} aria-label="Cerrar aviso de pago"><X size={20} aria-hidden /></button>
    </div>
  </aside>
}

export default function BrebNotices() {
  const [search] = useSearchParams()
  const history = search.get('vista') === 'historial'
  const alerts = useBreb()
  if (!alerts) return null
  const { offline } = alerts

  return <div className="breb-module">
    <nav className="breb-views" aria-label="Pagos Bre-B">
      <Link to={receivePath} aria-current={!history ? 'page' : undefined}><ScanLine size={19} aria-hidden /> Recibir pago</Link>
      <Link to={historyPath} aria-current={history ? 'page' : undefined}><History size={19} aria-hidden /> Historial</Link>
    </nav>
    {!offline && alerts.sourceError && !history && <p className="breb-history-message" role="status">No pudimos comprobar los avisos. Reintentando…</p>}
    {history ? <BrebHistory revision={alerts.revision} offline={offline} /> : <BrebReceive />}
    <details className="breb-preferences">
      <summary>Avisos de sonido y voz</summary>
      <div className="breb-audio-controls">
        <button type="button" className="panel-secondary" onClick={() => window.dispatchEvent(new Event('breb-push-settings'))}>Avisos con pantalla bloqueada</button>
        <button type="button" className="panel-secondary" aria-pressed={alerts.soundEnabled} onClick={() => void alerts.toggleSound()}>
          <Volume2 size={18} aria-hidden /> Sonido
        </button>
        <button type="button" className="panel-secondary" aria-pressed={alerts.voiceEnabled} disabled={!alerts.canSpeak} onClick={alerts.toggleVoice}>
          <Speech size={18} aria-hidden /> Voz
        </button>
        <button type="button" className="panel-secondary" disabled={!alerts.latest || !alerts.canSpeak} onClick={alerts.replayLatest}>
          <RotateCcw size={18} aria-hidden /> Repetir último aviso
        </button>
        {alerts.retry && <button type="button" className="panel-secondary" onClick={alerts.retryAudio}>Escuchar aviso pendiente</button>}
      </div>
      {!alerts.canSpeak && <p className="panel-note">Este navegador no permite la lectura en voz alta.</p>}
      {!alerts.ready && (alerts.soundEnabled || alerts.voiceEnabled) && <p className="panel-note">Toca la pantalla para habilitar el audio en este equipo.</p>}
      {alerts.audioError && <p className="panel-note" role="status">{alerts.audioError}</p>}
    </details>
  </div>
}
