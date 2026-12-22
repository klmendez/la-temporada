export type Customer = {
  phone: string
  name: string
  service: '' | 'recoger' | 'domicilio'
  neighborhood: string
  address: string
  reference: string
  birthDay: string
  birthMonth: string
  /** Dirección guardada elegida; `null` usa la más reciente y vacío indica otra dirección. */
  savedAddress: string | null
}

export const emptyCustomer: Customer = {
  phone: '',
  name: '',
  service: '',
  neighborhood: '',
  address: '',
  reference: '',
  birthDay: '',
  birthMonth: '',
  savedAddress: null,
}

export function normalizeMobile(phone: string) {
  return phone.replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, '')
}

const validMobile = /^3\d{9}$/
export const isMobile = (phone: string) => validMobile.test(phone)

export function prepareReference(phone: string, draft: string) {
  const key = 'temporada-pedido-preparado-' + phone
  const id =
    'LT-' +
    Array.from(crypto.getRandomValues(new Uint8Array(5)), (byte) =>
      byte.toString(16).padStart(2, '0'),
    )
      .join('')
      .toUpperCase()
  try {
    const previous = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (previous?.draft === draft && typeof previous.id === 'string')
      return previous.id
    sessionStorage.setItem(key, JSON.stringify({ id, draft }))
  } catch {
    // The prepared request can still be opened in WhatsApp.
  }
  return id
}
