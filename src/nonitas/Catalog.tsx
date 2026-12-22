import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Plus } from 'lucide-react'
import { FaWhatsapp } from 'react-icons/fa'
import { priceLabel, type Product } from './menu'
import ProductPhoto from './ProductPhoto'
import ProductOptions from './ProductOptions'
import type { ItemDetails } from './cart'
import {
  categoryLabel,
  featuredSeason,
  isYearRound,
  orderedCategories,
  otherSeasons,
  slug,
  whenLabel,
  type Season,
} from './seasons'

type Props = {
  position: RefObject<number>
  subtotal: string
  products: Product[]
  onAdd: (product: Product, units: ItemDetails[]) => void
  /** Sin temporada se muestra el catálogo completo. */
  season?: Season
  /** Categoría a la que saltar al abrir (slug de #catalogo/<temporada>/<categoría>). */
  category?: string
  date: Date
  whatsapp: string
}

const entranceDirections = ['left', 'right', 'top'] as const

function scrollToGroup(group: Element, rail: HTMLElement, behavior: ScrollBehavior) {
  const header = document.querySelector('.bar')!
  const top = window.scrollY + group.getBoundingClientRect().top
  window.scrollTo({
    top: Math.max(0, top - header.getBoundingClientRect().bottom - rail.offsetHeight - 10),
    behavior,
  })
}

const motion = (): ScrollBehavior =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'

export default function Catalog({
  position: positionRef,
  onAdd,
  subtotal,
  products,
  season,
  category,
  date,
  whatsapp,
}: Props) {
  const visible = season
    ? products.filter((product) => season.categories.includes(product.category))
    : products
  const present = [...new Set(visible.map(({ category }) => category))]
  const categories = season
    ? season.categories.filter((name) => present.includes(name))
    : orderedCategories(present, date)
  const firstCategory = categories[0]
  const sections = categories.map((name) => ({
    name,
    products: visible.filter((product) => product.category === name),
  }))
  const ordered = sections.flatMap(({ products: items }) => items)
  const featured = featuredSeason(date)
  const tabs = [featured, ...otherSeasons(featured, date)].filter(
    (item) => item === season || products.some((product) => item.categories.includes(product.category)),
  )
  const [active, setActive] = useState(firstCategory)
  const [product, setProduct] = useState<Product | null>(null)
  const rail = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const jumpTo = useRef(category)

  useLayoutEffect(() => {
    const bar = rail.current!
    const groups = Array.from(
      list.current!.querySelectorAll<HTMLElement>('[data-category]'),
    ).reverse()
    let frame = 0

    function trackSection() {
      frame = 0
      const line = bar.getBoundingClientRect().bottom + 26
      const atBottom =
        window.scrollY > 0 &&
        Math.ceil(window.scrollY + window.innerHeight) >=
          document.documentElement.scrollHeight - 2
      const current = atBottom
        ? groups[0]
        : groups.find((section) => section.getBoundingClientRect().top <= line)
      setActive(current?.dataset.category ?? firstCategory)
    }

    function schedule() {
      if (!location.hash.startsWith('#catalogo')) return
      positionRef.current = window.scrollY
      if (!frame) frame = requestAnimationFrame(trackSection)
    }

    window.scrollTo(0, positionRef.current)
    if (jumpTo.current) {
      const group = list.current!.querySelector(`[data-slug="${CSS.escape(jumpTo.current)}"]`)
      if (group) scrollToGroup(group, bar, 'instant')
      positionRef.current = window.scrollY
      jumpTo.current = undefined
      // La categoría solo sirve para llegar: volver atrás no debe saltar otra vez.
      history.replaceState(history.state, '', location.hash.split('/').slice(0, 2).join('/'))
    }
    trackSection()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)

    let reveal: IntersectionObserver | undefined
    if ('IntersectionObserver' in window) {
      reveal = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue
            entry.target.classList.add('in-view')
            reveal?.unobserve(entry.target)
          }
        },
        { threshold: 0.08 },
      )
      list
        .current!.querySelectorAll('.product')
        .forEach((producto) => reveal?.observe(producto))
    }
    return () => {
      reveal?.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [positionRef, products, firstCategory])

  useLayoutEffect(() => {
    const row = rail.current!.querySelector<HTMLElement>('.pills')!
    const pill = row.querySelector<HTMLButtonElement>('[aria-current]')
    if (!pill) return
    const offset =
      pill.getBoundingClientRect().left - row.getBoundingClientRect().left
    row.scrollTo({
      left: row.scrollLeft + offset - (row.clientWidth - pill.offsetWidth) / 2,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }, [active])

  function goTo(index: number) {
    scrollToGroup(list.current!.children[index], rail.current!, motion())
  }

  return (
    <section className="catalog">
      <div className="wrap catalog-title">
        {season && !isYearRound(season) && <p className="catalog-when">{whenLabel(season, date)}</p>}
        <h1>{season?.name ?? 'Catálogo'}</h1>
        {tabs.length > 0 && (
          <nav className="season-tabs" aria-label="Temporadas">
            <a href="#catalogo" aria-current={season ? undefined : 'page'}>Todo</a>
            {tabs.map((item) => (
              <a key={item.id} href={`#catalogo/${item.id}`} aria-current={item === season ? 'page' : undefined}>
                {item.name}
              </a>
            ))}
          </nav>
        )}
        {!visible.length && (season ? (
          <div className="catalog-soon">
            <p>Pronto publicaremos los productos de esta temporada.</p>
            <a className="primary" href={whatsapp} target="_blank" rel="noreferrer">
              <FaWhatsapp aria-hidden="true" /> Pregúntanos por WhatsApp
            </a>
          </div>
        ) : (
          <p>Por el momento no hay productos disponibles.</p>
        ))}
      </div>
      <div className="category-bar" ref={rail}>
        <nav className="wrap pills" aria-label="Categorías del catálogo">
          {sections.map(({ name }, index) => (
            <button
              key={name}
              aria-current={active === name ? 'location' : undefined}
              onClick={() => goTo(index)}
            >
              {categoryLabel(name)}
            </button>
          ))}
        </nav>
      </div>
      <div className="wrap catalog-list" ref={list}>
        {sections.map(({ name, products: items }, sectionIndex) => (
          <section
            key={name}
            className="catalog-group"
            data-category={name}
            data-slug={slug(name)}
            aria-labelledby={`category-${sectionIndex}`}
          >
            <h2 id={`category-${sectionIndex}`}>{categoryLabel(name)}</h2>
            {items.map((producto) => {
              const index = ordered.indexOf(producto)
              return (
              <article
                className={`product ${index % 2 ? 'flipped' : ''}`}
                data-entrance={entranceDirections[index % entranceDirections.length]}
                key={producto.photo}
              >
                <div className="product-copy">
                  <h3>{producto.name}</h3>
                  {producto.description && <p>{producto.description}</p>}
                  <div className="product-action">
                    <strong data-pending={producto.price > 0 ? undefined : true}>{priceLabel(producto.price)}</strong>
                    <button
                      aria-label={`Elegir ${producto.name}`}
                      aria-haspopup="dialog"
                      onClick={() => setProduct(producto)}
                    >
                      <Plus size={21} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div className="product-image">
                  <ProductPhoto
                    product={producto}
                    sizes="(min-width: 850px) 420px, 54vw"
                    eager={sectionIndex === 0}
                  />
                </div>
              </article>
              )
            })}
          </section>
        ))}
      </div>
      {product && (
        <ProductOptions
          product={product}
          onClose={() => setProduct(null)}
          subtotal={subtotal}
          onSave={(details) => onAdd(product, details)}
        />
      )}
    </section>
  )
}
