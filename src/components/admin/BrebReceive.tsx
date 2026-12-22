import { useState } from 'react'
import { Check, CheckCircle2, Copy, LoaderCircle, Maximize, WifiOff, X } from 'lucide-react'
import { sitePath } from '../../lib/sitePath'
import AdminDialog from './AdminDialog'
import { brebBank, brebMoney, brebOwner, paymentTime } from './brebData'
import { useBreb } from './brebContext'

const key = import.meta.env.VITE_TEMPORADA_BREB_KEY?.trim() ?? ''
const qr = sitePath('temporada/breb/qr.png')

/** Destellos dorados alrededor del QR, como en la portada de la tienda. */
function Sparks() {
  return <>{['a', 'b', 'c', 'd'].map(name => <svg key={name} className={`breb-spark breb-spark-${name}`} viewBox="0 0 24 24" aria-hidden>
    <path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12C7 11 11 7 12 0Z" />
  </svg>)}</>
}

function BrebWaiting() {
  const alerts = useBreb()
  const [startedAt, setStartedAt] = useState(Date.now)
  const lastPayment = alerts?.lastPayment
  const received = lastPayment && Date.parse(lastPayment.recorded_at ?? '') >= startedAt && Date.parse(paymentTime(lastPayment)) >= startedAt - 60_000

  return <div className="breb-monitor">
    <div role="status" className="breb-monitor-message" data-received={Boolean(received)}>
      {received ? <><CheckCircle2 size={24} aria-hidden /><div>
        <strong>Transacción confirmada{brebBank(lastPayment) ? ` por ${brebBank(lastPayment)}` : ''}</strong>
        <p>{brebOwner}, te hicieron un pago por valor de <b>{brebMoney(lastPayment.amount)}</b>{lastPayment.payer ? <>, de <b>{lastPayment.payer}</b></> : ''}.</p>
      </div></> : alerts?.offline || alerts?.sourceError ? <><WifiOff size={20} aria-hidden /><div>
        <strong>{alerts.offline ? 'Sin conexión' : 'Consultando el estado de los avisos'}</strong>
        <p>{alerts.offline ? 'Retomaremos la consulta al reconectar.' : 'Volveremos a consultar en unos segundos.'}</p>
      </div></> : <><LoaderCircle className="breb-progress" size={20} aria-hidden /><div>
        <strong>Esperando confirmación del banco</strong>
        <p>Si llega un abono, el aviso aparecerá aquí.</p>
      </div></>}
    </div>
    {received && <button className="panel-text" type="button" onClick={() => setStartedAt(Date.now())}>Esperar otro abono</button>}
  </div>
}

export function BrebQrDialog({ close }: { close: () => void }) {
  const [imageFailed, setImageFailed] = useState(false)
  return <AdminDialog title="QR Bre-B en pantalla completa" close={close}>
    <div className="breb-fullscreen">
      <div className="breb-dialog-head">
        <img className="breb-full-logo" src={sitePath('temporada/logo-completo.webp')} width="320" height="191" alt="La Temporada" />
        <button type="button" className="panel-icon" aria-label="Cerrar QR" onClick={close}><X size={24} aria-hidden /></button>
      </div>
      {imageFailed ? <p role="status">No pudimos cargar el QR.</p> :
        <img className="breb-qr" src={qr} alt="Código QR para pagar por Bre-B" onError={() => setImageFailed(true)} />}
      {key && <div className="breb-full-key"><span>Llave Bre-B</span><strong>{key}</strong></div>}
      <BrebWaiting />
      <footer className="breb-credit">Desarrollado por Akora</footer>
    </div>
  </AdminDialog>
}

export default function BrebReceive() {
  const [expanded, setExpanded] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const [feedback, setFeedback] = useState('')

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(key)
      setFeedback('Llave copiada.')
    } catch {
      setFeedback('El navegador no pudo copiarla. Puedes seleccionar el texto de la llave.')
    }
  }

  return <section className="breb-receive" id="breb-receive" aria-labelledby="breb-receive-title">
    <header className="breb-receive-title">
      <img className="breb-logo" src={sitePath('temporada/logo.webp')} width="152" height="160" alt="La Temporada" />
      <h2 id="breb-receive-title">Recibir pago</h2>
      <p className="panel-note">Escanea el QR desde tu banco o paga con la llave Bre-B.</p>
    </header>
    <div className="breb-qr-shell">
      {!imageFailed && <Sparks />}
      {imageFailed ? <p role="status">No pudimos cargar el QR. Usa la llave si está disponible.</p> :
        <img className="breb-qr" src={qr} alt="Código QR para pagar por Bre-B" onError={() => setImageFailed(true)} />}
    </div>
    <div className="breb-receive-copy">
      {key ? <div className="breb-key">
        <div><span>Llave Bre-B</span><strong>{key}</strong></div>
        <button type="button" className="panel-secondary" onClick={() => void copyKey()}>
          {feedback === 'Llave copiada.' ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
          Copiar llave
        </button>
      </div> : <p className="panel-note">Llave Bre-B pendiente de configurar.</p>}
      {feedback && <p className="panel-note" role="status">{feedback}</p>}
      {!imageFailed && <button type="button" className="panel-primary" aria-haspopup="dialog" onClick={() => setExpanded(true)}>
        <Maximize size={18} aria-hidden /> Ampliar QR
      </button>}
    </div>
    <BrebWaiting />
    {expanded && <BrebQrDialog close={() => setExpanded(false)} />}
  </section>
}
