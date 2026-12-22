import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import {
  ArrowRight,
  Clock,
  Gift,
  LockKeyhole,
  Menu as MenuIcon,
  MessageCircle,
  X,
  House,
  ShoppingBag,
  Star,
  Store,
} from 'lucide-react'
import { FaWhatsapp } from 'react-icons/fa'
import Catalog from './Catalog'
import Home from './Home'
import { findSeason, today } from './seasons'
import { hasPendingPrice, totalLabel, type Product } from './menu'
import { cartTotal, loadCart, saveCart, type ItemDetails } from './cart'
import Order from './Order'
import Checkout from './Checkout'
import { emptyCustomer } from './checkoutData'
import { isSupabaseConfigured } from '../lib/supabase'
import { loadStore, localStore } from './store'
import { sitePath } from '../lib/sitePath'
import { AkoraBar } from '../components/AkoraCredit'

const whatsapp = 'https://wa.me/573135707125'
const whatsappLabel = '313 570 7125'
const hours = 'Lunes a sábado · 9:00 a. m. a 7:00 p. m.'
const Reviews = lazy(() => import('../pages/Resenas'))
const screens = {
  inicio: 'Inicio',
  catalogo: 'Catálogo',
  pedido: 'Mi pedido',
  finalizar: 'Datos del pedido',
  contacto: 'Contacto',
  resenas: 'Reseñas',
  admin: 'Acceso del equipo',
}
type Screen = keyof typeof screens
/** #pantalla, o en el catálogo #catalogo/<temporada>/<categoría>. */
function currentRoute() {
  const [name, season, category] = location.hash.slice(1).split('/')
  const screen: Screen = Object.hasOwn(screens, name) ? (name as Screen) : 'inicio'
  return screen === 'catalogo' ? { screen, season, category } : { screen }
}
function Header({ screen, count }: { screen: Screen; count: number }) {
  const drawer = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  useLayoutEffect(() => {
    if (!open) return
    const el = drawer.current!
    const opener = trigger.current
    const openedAt = location.hash
    const desktop = matchMedia('(min-width: 47.5rem)')
    function close() {
      setOpen(false)
    }
    window.addEventListener('hashchange', close)
    desktop.addEventListener('change', close)
    const oldOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    el.showModal()
    return () => {
      el.close()
      document.documentElement.style.overflow = oldOverflow
      if (!desktop.matches && openedAt === location.hash) {
        opener?.focus({ preventScroll: true })
      }
      window.removeEventListener('hashchange', close)
      desktop.removeEventListener('change', close)
    }
  }, [open])
  useLayoutEffect(() => {
    let frame = 0
    function resize() {
      frame = 0
      document.documentElement.style.setProperty(
        '--shrink',
        Math.min(1, Math.max(0, window.scrollY / 110)).toString(),
      )
    }
    function scroll() {
      if (!frame) frame = requestAnimationFrame(resize)
    }
    resize()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', scroll)
    }
  }, [])
  return (
    <header className="top">
      <div className="wrap bar">
        <button
          className="hamburger"
          ref={trigger}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-label="Abrir menú"
          aria-expanded={open}
          aria-controls="navigation"
        >
          <MenuIcon size={25} />
        </button>
        <a className="brand" href="#inicio" aria-label="La Temporada, inicio">
          <img className="logo" alt="" src={sitePath('temporada/logo.webp')} width="152" height="160" />
          <span>
            La <b>Temporada</b>
          </span>
        </a>
        <nav aria-label="Principal">
          <a
            href="#inicio"
            aria-current={screen === 'inicio' ? 'page' : undefined}
          >
            Inicio
          </a>
          <a
            href="#catalogo"
            aria-current={screen === 'catalogo' ? 'page' : undefined}
          >
            Catálogo
          </a>
        </nav>
        <a
          className="bag"
          href="#pedido"
          aria-current={screen === 'pedido' ? 'page' : undefined}
          aria-label={`Mi pedido, ${count} productos`}
        >
          <ShoppingBag size={19} />
          <span>Mi pedido</span>
          <b>{count}</b>
        </a>
        <a
          className="mobile-menu-link"
          href={screen === 'inicio' ? '#pedido' : '#catalogo'}
          aria-current={screen === 'catalogo' ? 'page' : undefined}
        >
          {screen === 'inicio' ? `Mi pedido${count ? ` (${count})` : ''}` : 'Catálogo'}
        </a>
      </div>
      <dialog
        id="navigation"
        className="drawer"
        ref={drawer}
        aria-label="Menú principal"
        onCancel={(event) => {
          event.preventDefault()
          setOpen(false)
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false)
        }}
      >
        <div className="drawer-body">
          <div className="drawer-head">
            La Temporada
            <button aria-label="Cerrar menú" onClick={() => setOpen(false)}>
              <X />
            </button>
          </div>
          <nav aria-label="Navegación móvil">
            {([
              ['inicio', House], ['catalogo', Gift], ['pedido', ShoppingBag],
              ['contacto', MessageCircle], ['resenas', Star],
            ] as const).map(([id, Icon]) => {
              return (
                <a
                  key={id}
                  href={'#' + id}
                  aria-current={screen === id ? 'page' : undefined}
                  onClick={() => {
                    setOpen(false)
                    if (id === screen) window.scrollTo(0, 0)
                  }}
                >
                  <Icon />
                  {screens[id]}
                  {id === 'pedido' && <b>{count}</b>}
                </a>
              )
            })}
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
            >
              <FaWhatsapp />
              WhatsApp
            </a>
          </nav>
          <a className="staff" href={sitePath('admin/')} onClick={() => setOpen(false)}>
            <LockKeyhole size={18} />
            Acceso del equipo
          </a>
        </div>
      </dialog>
    </header>
  )
}

function Contact() {
  return (
    <section className="wrap shop-info">
      <a className="shop-back" href="#inicio"><ArrowRight size={17} aria-hidden="true" /> Inicio</a>
      <div className="shop-info-card">
        <h1>Contacto</h1>
        <div className="shop-social">
          <a href={whatsapp} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" /><span><strong>WhatsApp</strong><small>{whatsappLabel}</small></span><ArrowRight size={18} aria-hidden="true" /></a>
          <p className="shop-hours"><Clock aria-hidden="true" /><span><strong>Horario de atención</strong><small>{hours}</small></span></p>
        </div>
      </div>
    </section>
  )
}

export default function Nonitas() {
  const [route, setRoute] = useState(currentRoute)
  const [homeSeasonId, setHomeSeasonId] = useState<string>()
  const { screen } = route
  const season = findSeason(route.season)
  const date = today()
  // Cada temporada del catálogo recuerda su propia posición de desplazamiento.
  const [menuPositions] = useState(() => new Map<string, RefObject<number>>())
  const catalogKey = season?.id ?? ''
  if (!menuPositions.has(catalogKey)) menuPositions.set(catalogKey, { current: 0 })
  const [initial, setInitial] = useState(() => isSupabaseConfigured ? loadCart([]) : loadCart())
  const [store, setStore] = useState<typeof localStore | null>(
    isSupabaseConfigured ? null : localStore,
  )
  const [storeError, setStoreError] = useState(false)
  const [cart, setCart] = useState(initial.items)
  const [notes, setNotes] = useState(initial.notes)
  const [customer, setCustomer] = useState(emptyCustomer)
  const main = useRef<HTMLElement>(null)
  const count = cart.reduce((n, x) => n + x.qty, 0)
  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    loadStore().then((data) => {
      if (!active) return
      const saved = loadCart(data.products)
      setInitial(saved)
      setCart(saved.items)
      setNotes(saved.notes)
      setStore(data)
    }).catch(() => { if (active) setStoreError(true) })
    return () => { active = false }
  }, [])
  useEffect(() => {
    function sync() {
      setRoute(currentRoute())
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const seasonName = screen === 'catalogo' ? season?.name : undefined
  useLayoutEffect(() => {
    document.title = (seasonName ? seasonName + ' · ' : '') + screens[screen] + ' | La Temporada'
    if (screen !== 'catalogo') window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [screen, seasonName])
  useEffect(() => {
    if (store) saveCart(cart, notes)
  }, [cart, notes, store])
  const subtotal = cartTotal(cart)
  const subtotalText = totalLabel(subtotal, hasPendingPrice(cart))
  const hasBar = screen === 'catalogo' || screen === 'inicio'
  function add(product: Product, units: ItemDetails[]) {
    const lines = units.map((details) => ({
      id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
      product,
      ...details,
    }))
    setCart((items) => [...items, ...lines])
  }
  return (
    <>
      <a
        className="skip"
        href="#contenido"
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
      >
        Saltar al contenido
      </a>
      <Header screen={screen} count={count} />
      <main ref={main} id="contenido" data-screen={screen} tabIndex={-1}>
        {screen === 'inicio' && (
          <Home products={store?.products ?? null} date={date} whatsapp={whatsapp} selectedId={homeSeasonId} onSelectSeason={setHomeSeasonId} />
        )}
        {!store && (screen === 'catalogo' || screen === 'pedido' || screen === 'finalizar') && (
          <section className="empty wrap" role="status">
            <h1>{storeError ? 'El catálogo no está disponible' : 'Cargando el catálogo…'}</h1>
            {storeError && <button className="primary" onClick={() => location.reload()}>Volver a intentar</button>}
          </section>
        )}
        {store && screen === 'catalogo' && (
          <Catalog
            key={`${catalogKey}/${route.category ?? ''}`}
            onAdd={add}
            position={menuPositions.get(catalogKey)!}
            subtotal={subtotalText}
            products={store.products}
            season={season}
            category={route.category}
            date={date}
            whatsapp={whatsapp}
          />
        )}
        {store && screen === 'pedido' && (
          <Order
            {...{ cart, setCart, notes, setNotes, subtotal }}
            onAdd={add}
            revision={initial.notice}
          />
        )}
        {store && screen === 'finalizar' && (
          <Checkout {...{ cart, notes, whatsapp, customer, setCustomer }} zones={store.zones} canSaveOrders={store.canSaveOrders} />
        )}
        {screen === 'resenas' && <Suspense fallback={<p className="wrap" role="status">Cargando reseñas…</p>}><Reviews /></Suspense>}
        {screen === 'contacto' && <Contact />}
        {screen === 'admin' && (
          <section className="empty wrap">
            <LockKeyhole />
            <h1>Acceso del equipo</h1>
            <a className="primary" href={sitePath('admin/')}>
              Ir a administración <ArrowRight />
            </a>
          </section>
        )}
      </main>
      {hasBar && (
        <aside className="order-dock" aria-label="Resumen del pedido">
          <div className="wrap dock-inner">
            <span key={count} className="dock-icon">
              <ShoppingBag size={21} />
            </span>
            <div className="dock-copy" aria-live="polite">
              <b>Mi pedido</b>
              <span>
                {count
                  ? `${count} ${count === 1 ? 'producto' : 'productos'} · ${subtotalText}`
                  : 'Vacío · $0'}
              </span>
            </div>
            <a className="primary" href="#pedido">
              Ver pedido <ArrowRight size={16} />
            </a>
          </div>
        </aside>
      )}
      <footer>
        <div className="wrap foot">
          <a href="#contacto"><MessageCircle /> Contacto</a>
          <a href={whatsapp} target="_blank" rel="noreferrer">
            <FaWhatsapp /> {whatsappLabel}
          </a>
          <a href="#resenas">Reseñas</a>
          <a href={sitePath('admin/')}>
            <Store /> Acceso del equipo
          </a>
        </div>
      </footer>
      <AkoraBar />
    </>
  )
}
