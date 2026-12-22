import { bogotaStart, bogotaToday, periodDates } from '../../lib/adminPeriods'

export type BrebNotice = {
  id: number
  payer: string | null
  amount: number
  account_last4: string | null
  received_at: string
  recorded_at?: string
  operation_at: string | null
  bank_source: 'nequi' | 'bancolombia' | null
  bank_reference: string | null
}

export type BrebAnnouncement = Pick<BrebNotice, 'id' | 'payer' | 'amount'>
export type BrebPage = { count: number; totalVerified: number; rows: BrebNotice[] }
export const brebFields = 'id,payer,amount,account_last4,received_at,recorded_at,operation_at,bank_source,bank_reference'
export const brebPageSize = 20

const zone = 'America/Bogota'
const amountFormat = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 })
const day = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' })
const longDay = new Intl.DateTimeFormat('es-CO', { timeZone: zone, day: 'numeric', month: 'long', year: 'numeric' })
const clock = new Intl.DateTimeFormat('es-CO', { timeZone: zone, hour: 'numeric', minute: '2-digit' })
const dateTime = new Intl.DateTimeFormat('es-CO', { timeZone: zone, dateStyle: 'medium', timeStyle: 'short' })

export const brebMoney = (value: number) => `$ ${amountFormat.format(value)}`
export const paymentTime = (notice: BrebNotice) => notice.operation_at ?? notice.received_at
export const brebDayKey = (iso: string) => day.format(new Date(iso))
export const brebDay = (iso: string) => longDay.format(new Date(iso))
export const brebTime = (iso: string) => clock.format(new Date(iso))
export const brebDateTime = (iso: string) => dateTime.format(new Date(iso))
export const payerLabel = (notice: BrebAnnouncement) => notice.payer || 'Remitente sin identificar'
export const brebBank = (notice: BrebNotice) => notice.bank_source === 'nequi' ? 'Nequi' : notice.bank_source === 'bancolombia' ? 'Bancolombia' : null
/** Titular de la cuenta que recibe los pagos: el aviso le habla a ella. */
export const brebOwner = 'Nanci Quilindo'

export const brebPhrase = (notice: BrebAnnouncement, verified = true) => {
  const cents = Math.round(notice.amount * 100)
  const pesos = Math.floor(cents / 100)
  const change = cents % 100
  const amount = `${pesos} ${pesos === 1 ? 'peso' : 'pesos'}${change ? ` con ${change} ${change === 1 ? 'centavo' : 'centavos'}` : ''}`
  if (!verified) return `Aviso sin verificar. ${notice.payer ? `${notice.payer} ha enviado ${amount}` : `Importe de ${amount}`}.`
  return `Transacción confirmada. ${brebOwner}, te hicieron un pago por valor de ${amount}${notice.payer ? `, de ${notice.payer}` : ''}.`
}

export type BrebPeriod = 'hoy' | 'ayer' | 'semana' | 'mes' | 'todo' | 'personalizado'

export function brebRange(period: BrebPeriod, start: string, end: string, today = bogotaToday()) {
  if (period === 'todo') return { from: null, until: null }
  if (period === 'personalizado') {
    if (!start || !end || start > end || Number.isNaN(bogotaStart(start).getTime()) || Number.isNaN(bogotaStart(end).getTime())) return null
    return { from: bogotaStart(start).toISOString(), until: bogotaStart(periodDates(end, 'dia').until).toISOString() }
  }
  if (period === 'ayer') {
    const previous = bogotaStart(today)
    previous.setUTCDate(previous.getUTCDate() - 1)
    return { from: previous.toISOString(), until: bogotaStart(today).toISOString() }
  }
  const { from, until } = periodDates(today, period === 'hoy' ? 'dia' : period)
  return { from: bogotaStart(from).toISOString(), until: bogotaStart(until).toISOString() }
}
