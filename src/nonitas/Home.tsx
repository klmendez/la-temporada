import type { ComponentType, SVGProps } from 'react'
import { ArrowRight, Backpack, CalendarDays, Flower, Gift } from 'lucide-react'
import { FaWhatsapp } from 'react-icons/fa'
import { PiSoccerBall } from 'react-icons/pi'
import type { Product } from './menu'
import ProductPhoto from './ProductPhoto'
import { featuredSeason, isActive, otherSeasons, whenLabel, type Season } from './seasons'
import { sitePath } from '../lib/sitePath'

type Props = {
  /** null mientras carga el catálogo. */
  products: Product[] | null
  date: Date
  whatsapp: string
  selectedId?: string
  onSelectSeason: (id: string) => void
}

const inSeason = (season: Season, products: Product[] | null) =>
  products?.filter((product) => season.categories.includes(product.category)) ?? []

/** «¡Llegó la Navidad!» o «¡Ya viene la Navidad!»: [texto, parte en color]. */
function headline(season: Season, date: Date): [string, string] {
  if (season.headline) return season.headline
  return [`¡${isActive(season, date) ? 'Llegó' : 'Ya viene'} ${season.article}`, `${season.name}!`]
}

function SantaHat(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" className="santa-hat" {...props}>
      <path d="M13 45C14 27 25 13 40 13c9 0 14 6 14 14l-4 3c-1-5-5-8-10-6 5 5 9 13 10 21Z" fill="#d62828" />
      <circle cx="53" cy="30" r="6.5" fill="#fff" stroke="#f0d6d6" strokeWidth="1.5" />
      <rect x="8" y="42" width="50" height="13" rx="6.5" fill="#fff" stroke="#f0d6d6" strokeWidth="1.5" />
    </svg>
  )
}

type Icon = ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
/** Ícono y color de cada burbuja; una temporada nueva usa el regalo hasta tener el suyo. */
const bubbles: Record<string, { Icon: Icon; tone: 'rose' | 'sun' | 'pink' }> = {
  navidad: { Icon: SantaHat, tone: 'rose' },
  hinchas: { Icon: PiSoccerBall, tone: 'sun' },
  escolar: { Icon: Backpack, tone: 'sun' },
  madre: { Icon: Flower, tone: 'pink' },
}

function Spark({ className }: { className: string }) {
  return (
    <svg className={`spark ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12C7 11 11 7 12 0Z" />
    </svg>
  )
}

const coverSizes = '(min-width: 47.5rem) min(40vw, 28rem, 45svh), min(72vw, 30svh)'

function Cover({ season, product }: { season: Season; product?: Product }) {
  const kind = season.cover ? 'portada' : product ? 'producto' : 'logo'
  let picture
  if (season.cover) {
    const base = sitePath(`temporada/${season.cover.name}`)
    picture = (
      <img
        fetchPriority="high"
        src={`${base}-600.webp`}
        srcSet={`${base}-600.webp 600w, ${base}-1200.webp 1200w`}
        sizes={coverSizes}
        width="1200"
        height="960"
        alt={season.cover.alt}
      />
    )
  } else if (product) {
    picture = <ProductPhoto product={product} sizes={coverSizes} eager />
  } else {
    picture = <img src={sitePath('temporada/logo-completo.webp')} width="320" height="191" alt="" />
  }
  return (
    <div className="portrait" data-kind={kind}>
      <div className="portrait-disc">{picture}</div>
      <Spark className="spark-a" />
      <Spark className="spark-b" />
      <Spark className="spark-c" />
      <Spark className="spark-d" />
    </div>
  )
}

export default function Home({ products, date, whatsapp, selectedId, onSelectSeason }: Props) {
  const featured = featuredSeason(date)
  const seasons = [featured, ...otherSeasons(featured, date)]
  const selected = seasons.find(({ id }) => id === selectedId) ?? featured
  const items = inSeason(selected, products)
  const comingSoon = products !== null && items.length === 0
  const [lead, highlight] = headline(selected, date)

  return (
    <div className="home-page wrap">
      <section className="home" aria-labelledby="season-title" id="season-details">
        <Cover key={selected.id} season={selected} product={items[0]} />
        <div className="intro">
          <p className="eyebrow">
            <CalendarDays aria-hidden="true" />
            {whenLabel(selected, date)}
          </p>
          <h1 id="season-title" aria-live="polite">
            {lead} <em>{highlight}</em>
          </h1>
          <p className="tagline">{comingSoon ? 'Pronto publicaremos sus productos.' : selected.tagline}</p>
          <div className="home-actions">
            {comingSoon ? (
              <a className="primary" href={whatsapp} target="_blank" rel="noreferrer">
                <FaWhatsapp aria-hidden="true" /> Pregúntanos por WhatsApp
              </a>
            ) : (
              <a className="primary" href={`#catalogo/${selected.id}`}>
                Ver productos <ArrowRight aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </section>

      <section className="explore" aria-labelledby="explore-title">
        <h2 id="explore-title">Explora las temporadas</h2>
        <div className="season-bubbles" role="group" aria-labelledby="explore-title">
          {seasons.map((season) => {
            const { Icon, tone } = bubbles[season.id] ?? { Icon: Gift, tone: 'sun' }
            return (
              <button
                key={season.id}
                className="season-bubble"
                aria-pressed={season.id === selected.id}
                aria-controls="season-details"
                onClick={() => onSelectSeason(season.id)}
              >
                <span className="season-bubble-art" data-tone={tone}>
                  <Icon aria-hidden />
                </span>
                {season.name}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
