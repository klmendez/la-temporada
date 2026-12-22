import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { bogotaToday } from '../../lib/adminPeriods'
import AdminDialog from './AdminDialog'
import { EmptyState, Skeleton } from './AdminState'
import {
  brebBank, brebDateTime, brebDay, brebDayKey, brebMoney, brebPageSize, brebRange, brebTime, payerLabel, paymentTime,
  type BrebNotice, type BrebPage, type BrebPeriod,
} from './brebData'

const periods: [BrebPeriod, string][] = [
  ['hoy', 'Hoy'], ['ayer', 'Ayer'], ['semana', 'Esta semana'], ['mes', 'Este mes'],
  ['todo', 'Todas las fechas'], ['personalizado', 'Elegir fechas'],
]

function Status({ notice }: { notice: BrebNotice }) {
  const bank = brebBank(notice)
  return <span className="breb-status" data-verified={Boolean(notice.bank_source)}>
    {bank ? <><CheckCircle2 size={15} aria-hidden /> Confirmado por {bank}</> : 'Aviso recibido'}
  </span>
}

function Detail({ notice, close }: { notice: BrebNotice; close: () => void }) {
  const bank = brebBank(notice)
  return <AdminDialog title="Detalle de la operación Bre-B" close={close}>
    <section className="breb-detail">
      <div className="breb-dialog-head">
        <h2>Detalle de la operación</h2>
        <button type="button" className="panel-icon" aria-label="Cerrar detalle" onClick={close}><X size={22} aria-hidden /></button>
      </div>
      <div className="breb-detail-amount">
        <strong className="breb-total">{brebMoney(notice.amount)}</strong>
        <Status notice={notice} />
      </div>
      <p className="panel-note">{bank ? `Confirmación recibida por correo autenticado de ${bank}.` : 'Falta cotejar este aviso con el correo original del banco.'}</p>
      <dl>
        <div><dt>Remitente</dt><dd>{payerLabel(notice)}</dd></div>
        <div><dt>{notice.operation_at ? 'Fecha y hora del pago' : 'Fecha y hora del aviso'}</dt><dd><time dateTime={paymentTime(notice)}>{brebDateTime(paymentTime(notice))}</time></dd></div>
        {notice.bank_reference && <div><dt>Referencia</dt><dd>{notice.bank_reference}</dd></div>}
        {notice.account_last4 && <div><dt>Cuenta receptora</dt><dd>•••• {notice.account_last4}</dd></div>}
      </dl>
    </section>
  </AdminDialog>
}

export default function BrebHistory({ revision, offline }: { revision: number; offline: boolean }) {
  const [period, setPeriod] = useState<BrebPeriod>('hoy')
  const [start, setStart] = useState(bogotaToday)
  const [end, setEnd] = useState(bogotaToday)
  const [page, setPage] = useState(0)
  const [detail, setDetail] = useState<number | null>(null)
  const [retry, setRetry] = useState(0)
  const [snapshot, setSnapshot] = useState<{ key: string; value: BrebPage } | null>(null)
  const [failure, setFailure] = useState('')
  const range = brebRange(period, start, end)
  const from = range?.from ?? null
  const until = range?.until ?? null
  const key = range ? `${from}/${until}/${page}` : ''
  const result = snapshot?.key === key ? snapshot.value : null
  const activeNotice = result?.rows.find(({ id }) => id === detail)

  useEffect(() => {
    const db = supabase
    if (!db || !key || offline) return
    const controller = new AbortController()
    void (async () => {
      try {
        const { data, error } = await db.rpc('list_breb_payments', {
          p_from: from, p_until: until, p_offset: page * brebPageSize,
        }).abortSignal(controller.signal)
        if (error) throw error
        if (controller.signal.aborted) return
        setSnapshot({ key, value: data as BrebPage })
        setFailure('')
      } catch {
        if (!controller.signal.aborted) setFailure(key)
      }
    })()
    return () => controller.abort()
  }, [from, until, key, page, revision, retry, offline])

  useEffect(() => {
    if (!key || failure !== key || offline) return
    const retryTimer = window.setTimeout(() => setRetry(value => value + 1), 15_000)
    return () => window.clearTimeout(retryTimer)
  }, [failure, key, offline, retry])

  const groups = new Map<string, BrebNotice[]>()
  for (const notice of result?.rows ?? []) {
    const day = brebDayKey(paymentTime(notice))
    const group = groups.get(day) ?? []
    group.push(notice)
    groups.set(day, group)
  }
  const error = failure === key || !supabase

  return <section className="breb-history" id="breb-history" aria-labelledby="breb-history-title">
    <div className="breb-history-head">
      <h2 id="breb-history-title">Historial de pagos</h2>
      <label className="breb-period">Período
        <select value={period} onChange={event => { setPeriod(event.target.value as BrebPeriod); setPage(0) }}>
          {periods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
    {period === 'personalizado' && <div className="breb-dates">
      <label>Desde<input type="date" value={start} onChange={event => { setStart(event.target.value); setPage(0) }} /></label>
      <label>Hasta<input type="date" value={end} onChange={event => { setEnd(event.target.value); setPage(0) }} /></label>
    </div>}
    {!range ? <p role="status" className="panel-note">Completa ambas fechas. La fecha final debe ser igual o posterior a la inicial.</p> : <>
      {(offline || error) && <div role="status" className="breb-history-message">
        <p>{offline ? 'Sin conexión. El historial se actualizará al volver a conectarte.' : 'No pudimos actualizar el historial.'}{result && ' Se muestra la última consulta.'}</p>
        {!offline && <button type="button" className="panel-secondary" onClick={() => { setFailure(''); setRetry(value => value + 1) }}>Reintentar</button>}
      </div>}
      {!result && !error && !offline && <Skeleton label="Cargando pagos Bre-B" />}
      {result && <>
        <div className="breb-history-total"><span>Total recibido · pagos confirmados</span><strong className="breb-total">{brebMoney(result.totalVerified)}</strong></div>
        {result.count === 0 && <EmptyState>No hay transacciones en este período.</EmptyState>}
        {[...groups].map(([day, notices]) => <section key={day} className="breb-day">
          <h3><time dateTime={day}>{brebDay(paymentTime(notices[0]))}</time></h3>
          <ul>{notices.map(notice => <li key={notice.id}>
            <button type="button" className="breb-entry" onClick={() => setDetail(notice.id)} aria-haspopup="dialog">
              <span className="breb-entry-person"><strong>{payerLabel(notice)}</strong>
                <time dateTime={paymentTime(notice)}>{brebTime(paymentTime(notice))}{!notice.operation_at && ' · hora del aviso'}</time></span>
              <span className="breb-entry-value"><strong>{brebMoney(notice.amount)}</strong><Status notice={notice} /></span>
              <ChevronRight size={18} aria-hidden />
            </button>
          </li>)}</ul>
        </section>)}
        {result.count > brebPageSize && <nav className="breb-pages" aria-label="Páginas del historial">
          <button type="button" className="panel-icon" aria-label="Página anterior" disabled={page === 0 || offline} onClick={() => setPage(page - 1)}><ChevronLeft size={22} aria-hidden /></button>
          <span>Página {page + 1} de {Math.ceil(result.count / brebPageSize)}</span>
          <button type="button" className="panel-icon" aria-label="Página siguiente" disabled={(page + 1) * brebPageSize >= result.count || offline} onClick={() => setPage(page + 1)}><ChevronRight size={22} aria-hidden /></button>
        </nav>}
      </>}
    </>}
    {activeNotice && <Detail notice={activeNotice} close={() => setDetail(null)} />}
  </section>
}
