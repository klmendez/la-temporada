import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Search, User, ShoppingCart, Menu, X, MessageCircle, ChevronDown } from 'lucide-react';
import { waLink } from '../data/products';
import { useTemporada } from '../context/TemporadaContext';
import { useCart } from '../context/CartContext';

const simpleLinks = [
  { to: '/', label: 'Inicio' },
  { to: '/tienda', label: 'Tienda' },
  { to: '/nosotros', label: 'Nosotros' },
  { to: '/contacto', label: 'Contacto' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [colOpen, setColOpen] = useState(false);
  const [mobileColOpen, setMobileColOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const { temporadaActiva, temporadas, habilitadaMap } = useTemporada();
  const { totalItems, setDrawerOpen } = useCart();

  const colecciones = [
    ...temporadas.filter((t) => habilitadaMap[t.id] !== false),
    ...temporadas.filter((t) => habilitadaMap[t.id] === false),
  ].map((t) => ({ to: t.ctaLink, label: t.nombre, id: t.id, habilitada: habilitadaMap[t.id] !== false }));

  const isColeccionActive = colecciones.some((c) => location.pathname === c.to);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setColOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setColOpen(false);
  }, [location]);

  return (
    <>
      {/* Announcement bar con marquee */}
      <div className="bg-amarillo text-black text-sm font-semibold py-2 overflow-hidden flex items-center justify-between">
        <div className="flex-1 overflow-hidden">
          <div className="animate-marquee whitespace-nowrap">
            {[...Array(4)].map((_, i) => (
              <span key={i} className="inline-flex items-center gap-2 px-8">
                <MessageCircle size={13} className="flex-shrink-0" />
                {temporadaActiva.announcement}
                <span className="mx-4 opacity-40">·</span>
              </span>
            ))}
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-3 text-black pl-4 pr-4 flex-shrink-0 bg-amarillo">
          <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:opacity-70 transition-opacity">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
          </a>
          <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook" className="hover:opacity-70 transition-opacity">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
          </a>
          <a href="https://tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok" className="hover:opacity-70 transition-opacity">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
          </a>
        </div>
      </div>

      {/* Main header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 lg:h-24">
            {/* Logo */}
            <Link to="/" className="flex items-center flex-shrink-0">
              <img src="/logo.png" alt="La Temporada" className="h-16 lg:h-20 w-auto" />
            </Link>

            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-6 lg:gap-8">
              {/* Inicio */}
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `text-sm font-semibold transition-colors ${isActive ? 'text-black border-b-2 border-amarillo pb-0.5' : 'text-gray-600 hover:text-black'}`
                }
              >
                Inicio
              </NavLink>

              {/* Colecciones dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setColOpen(!colOpen)}
                  className={`flex items-center gap-1 text-sm font-semibold transition-colors ${
                    isColeccionActive ? 'text-black border-b-2 border-amarillo pb-0.5' : 'text-gray-600 hover:text-black'
                  }`}
                >
                  Colecciones
                  <ChevronDown size={14} className={`transition-transform duration-200 ${colOpen ? 'rotate-180' : ''}`} />
                </button>

                {colOpen && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50">
                    <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-l border-t border-gray-100 rotate-45" />
                    {colecciones.map(({ to, label, id, habilitada }) => (
                      <Link
                        key={id}
                        to={to}
                        className="flex items-center justify-between px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-amarillo-light hover:text-black transition-colors gap-2"
                      >
                        <span className={habilitada ? '' : 'opacity-60'}>{label}</span>
                        {!habilitada && (
                          <span className="text-[9px] font-bold bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded-full uppercase tracking-wide flex-shrink-0">
                            Pronto
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Resto de links */}
              {simpleLinks.slice(1).map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `text-sm font-semibold transition-colors ${isActive ? 'text-black border-b-2 border-amarillo pb-0.5' : 'text-gray-600 hover:text-black'}`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>

            {/* Icons */}
            <div className="flex items-center gap-3">
              <button aria-label="Buscar" className="hidden sm:flex p-2 text-gray-600 hover:text-black transition-colors">
                <Search size={20} />
              </button>
              <button aria-label="Cuenta" className="hidden sm:flex p-2 text-gray-600 hover:text-black transition-colors">
                <User size={20} />
              </button>
              <button
                aria-label="Carrito"
                onClick={() => setDrawerOpen(true)}
                className="p-2 text-gray-600 hover:text-black transition-colors relative"
              >
                <ShoppingCart size={20} />
                {totalItems > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-amarillo text-black text-xs font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    {totalItems > 9 ? '9+' : totalItems}
                  </span>
                )}
              </button>
              <button
                className="md:hidden p-2 text-gray-700"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label="Menú"
              >
                {menuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-4 py-4 flex flex-col gap-1">
            <NavLink to="/" end onClick={() => setMenuOpen(false)} className={({ isActive }) => `text-base font-semibold py-2 ${isActive ? 'text-black' : 'text-gray-600'}`}>
              Inicio
            </NavLink>

            {/* Colecciones expandible */}
            <div>
              <button
                onClick={() => setMobileColOpen(!mobileColOpen)}
                className="w-full flex items-center justify-between text-base font-semibold py-2 text-gray-600"
              >
                Colecciones
                <ChevronDown size={16} className={`transition-transform duration-200 ${mobileColOpen ? 'rotate-180' : ''}`} />
              </button>
              {mobileColOpen && (
                <div className="pl-4 flex flex-col gap-1 border-l-2 border-amarillo ml-1 mb-1">
                  {colecciones.map(({ to, label, id, habilitada }) => (
                    <Link
                      key={id}
                      to={to}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between text-sm font-semibold py-1.5 text-gray-600 hover:text-black transition-colors"
                    >
                      <span className={habilitada ? '' : 'opacity-60'}>{label}</span>
                      {!habilitada && (
                        <span className="text-[9px] font-bold bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                          Pronto
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {simpleLinks.slice(1).map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => `text-base font-semibold py-2 ${isActive ? 'text-black' : 'text-gray-600'}`}
              >
                {label}
              </NavLink>
            ))}

            <a
              href={waLink('Hola, quiero más información sobre sus productos')}
              target="_blank"
              rel="noreferrer"
              className="mt-3 bg-green-500 text-white text-center font-bold py-3 rounded-full flex items-center justify-center gap-2"
            >
              <MessageCircle size={18} />
              Comprar por WhatsApp
            </a>
          </div>
        )}
      </header>
    </>
  );
}
