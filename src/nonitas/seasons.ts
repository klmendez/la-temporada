/**
 * Temporadas de la tienda: agrupan las categorías del catálogo y deciden qué destaca el inicio.
 *
 * - `categories` usa los nombres de categoría tal como están en el catálogo (Supabase o menu.ts).
 *   Para sumar productos a una temporada, basta con crearlos en el panel con una de esas categorías.
 * - `from` y `to` son fechas «MM-DD», ambas incluidas, y pueden cruzar el año (12-26 a 02-29).
 *   Sin fechas, la temporada está disponible todo el año.
 * - El inicio destaca la temporada vigente; si no hay ninguna, la próxima que empieza.
 */
export type Season = {
  /** Va en la dirección: #catalogo/<id>. */
  id: string
  name: string
  categories: string[]
  from?: string
  to?: string
  /**
   * Título del inicio. Con fechas se arma solo: «¡Llegó la Navidad!» si está vigente y
   * «¡Ya viene la Navidad!» si no. `headline` lo reemplaza: [texto, parte en color].
   */
  article: 'la' | 'el'
  headline?: [string, string]
  /** Frase corta bajo el título. */
  tagline: string
  /** Foto de portada en static/temporada/, en 600 y 1200 px de ancho (5:4). */
  cover?: { name: string; alt: string }
}

export const seasons: Season[] = [
  {
    id: 'navidad',
    name: 'Navidad',
    categories: ['Navidad', 'Juguetería'],
    from: '11-01',
    to: '12-25',
    article: 'la',
    tagline: 'Encuentra gorros navideños y juguetes.',
    cover: { name: 'portada', alt: 'Gorro de reno, gorro navideño rojo y gorro verde con luces' },
  },
  {
    id: 'escolar',
    name: 'Temporada escolar',
    categories: ['Temporada escolar'],
    from: '12-26',
    to: '02-29',
    article: 'la',
    tagline: 'Encuentra lo necesario para el regreso a clases.',
  },
  {
    id: 'madre',
    name: 'Día de la Madre',
    categories: ['Día de la Madre'],
    from: '04-01',
    to: '05-31',
    article: 'el',
    tagline: 'Encuentra arreglos, velas y detalles para mamá.',
  },
  {
    id: 'hinchas',
    name: 'Hinchas de Colombia',
    categories: ['Camisetas Colombia', 'Banderas', 'Accesorios de hincha', 'Trofeos y figuras'],
    article: 'la',
    headline: ['¡Vamos,', 'Colombia!'],
    tagline: 'Encuentra camisetas, banderas y accesorios de hincha.',
  },
]

const monthDay = (date: Date) =>
  `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const isYearRound = (season: Season) => !season.from || !season.to

export function isActive(season: Season, date: Date) {
  if (isYearRound(season)) return true
  const today = monthDay(date)
  const { from = '', to = '' } = season
  return from <= to ? today >= from && today <= to : today >= from || today <= to
}

/** La próxima vez que llega «MM-DD», contando hoy. 02-29 en un año sin bisiesto es el 28. */
function upcoming(monthDayText: string, date: Date) {
  const [month, day] = monthDayText.split('-').map(Number)
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  for (let year = today.getFullYear(); ; year++) {
    const result = new Date(year, month - 1, Math.min(day, new Date(year, month, 0).getDate()))
    if (result >= today) return result
  }
}

/** Próximo día en que empieza (hoy, si empieza hoy). */
export const nextStart = (season: Season, date: Date) => upcoming(season.from ?? '01-01', date)

const dayLabel = (date: Date) =>
  date.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })

/** «Todo el año», «Hasta el 25 de diciembre» o «Desde el 1 de abril». */
export function whenLabel(season: Season, date: Date) {
  if (isYearRound(season)) return 'Todo el año'
  return isActive(season, date)
    ? `Hasta el ${dayLabel(upcoming(season.to ?? '12-31', date))}`
    : `Desde el ${dayLabel(nextStart(season, date))}`
}

const dated = seasons.filter((season) => !isYearRound(season))

/** La temporada vigente con fecha o, si no hay, la próxima en empezar. */
export function featuredSeason(date: Date) {
  return (
    dated.find((season) => isActive(season, date)) ??
    [...dated].sort((a, b) => +nextStart(a, date) - +nextStart(b, date))[0] ??
    seasons[0]
  )
}

/** Las demás temporadas: primero las de todo el año, luego por fecha de inicio. */
export function otherSeasons(featured: Season, date: Date) {
  const rest = seasons.filter((season) => season !== featured)
  return [
    ...rest.filter(isYearRound),
    ...rest
      .filter((season) => !isYearRound(season))
      .sort((a, b) => {
        const active = Number(isActive(b, date)) - Number(isActive(a, date))
        return active || +nextStart(a, date) - +nextStart(b, date)
      }),
  ]
}

export const findSeason = (id?: string) => seasons.find((season) => season.id === id)

export const categoryLabel = (name: string) => name === 'Navidad' ? 'Gorros navideños' : name

/** Orden del catálogo completo: temporada destacada, las demás y al final lo que no tenga temporada. */
export function orderedCategories(categories: string[], date: Date) {
  const featured = featuredSeason(date)
  const order = [featured, ...otherSeasons(featured, date)].flatMap((season) => season.categories)
  const rank = (name: string) => {
    const index = order.indexOf(name)
    return index < 0 ? order.length : index
  }
  return [...categories].sort((a, b) => rank(a) - rank(b))
}

/** «Accesorios de hincha» → «accesorios-de-hincha», para la dirección. */
export const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/**
 * Fecha de hoy. En desarrollo se puede simular otra con ?fecha=2027-01-10 para revisar
 * cómo se ve el inicio en otra temporada.
 */
export function today() {
  if (import.meta.env?.DEV) {
    const forced = new URLSearchParams(location.search).get('fecha')
    const match = forced && /^(\d{4})-(\d{2})-(\d{2})$/.exec(forced)
    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  return new Date()
}
