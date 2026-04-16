import { useRef, useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Truck, ShieldCheck, Heart, MessageCircle, ShoppingBag, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { getProductosDestacados, productasColombia, productosMadre, productosJugueteria, waLink } from '../data/products';
import { useTemporada } from '../context/TemporadaContext';

const ALL_STATIC_IDS = new Set(
  [...productasColombia, ...productosMadre, ...productosJugueteria].map((p) => String(p.id))
);

export default function Home() {
  const { temporadaActiva, habilitadaMap, temporadas, imageOverrides, productos: firestoreProds } = useTemporada();

  const productosDestacados = useMemo(() => {
    const staticFeatured = getProductosDestacados(habilitadaMap);
    const fsExtra = firestoreProds
      .filter((p) => !ALL_STATIC_IDS.has(String(p.id)))
      .slice(0, 4);
    const merged = [...staticFeatured, ...fsExtra];
    return merged.filter((p, i, arr) => arr.findIndex((x) => String(x.id) === String(p.id)) === i);
  }, [habilitadaMap, firestoreProds]);

  // Reorder: inactive split to edges, active in the center
  const orderedTemporadas = useMemo(() => {
    const active = temporadas.filter((t) => habilitadaMap[t.id] !== false);
    const inactive = temporadas.filter((t) => habilitadaMap[t.id] === false);
    const half = Math.floor(inactive.length / 2);
    return [...inactive.slice(0, half), ...active, ...inactive.slice(half)];
  }, [temporadas, habilitadaMap]);

  // Indices of habilitada temporadas for auto-scroll cycling
  const habilitadaIndices = useMemo(
    () => orderedTemporadas.reduce((acc, t, i) => { if (habilitadaMap[t.id] !== false) acc.push(i); return acc; }, []),
    [orderedTemporadas, habilitadaMap],
  );

  const t = temporadaActiva;
  const carouselRef = useRef(null);
  const pausedRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const habilitadaSlotRef = useRef(0);
  const CARD_W = 300;

  function goTo(idx) {
    const el = carouselRef.current;
    if (!el) return;
    const total = temporadas.length;
    if (total === 0) return;
    const clamped = ((idx % total) + total) % total;
    activeIndexRef.current = clamped;
    setActiveIndex(clamped);
    const offset = clamped * CARD_W - (el.clientWidth - CARD_W) / 2;
    el.scrollTo({ left: Math.max(0, offset), behavior: 'smooth' });
  }

  function scrollHabilitada(dir) {
    if (habilitadaIndices.length === 0) return;
    const len = habilitadaIndices.length;
    const currentSlot = habilitadaIndices.indexOf(activeIndexRef.current);
    const base = currentSlot >= 0 ? currentSlot : habilitadaSlotRef.current;
    const nextSlot = ((base + dir) + len) % len;
    habilitadaSlotRef.current = nextSlot;
    goTo(habilitadaIndices[nextSlot]);
  }

  useEffect(() => {
    const id = setInterval(() => {
      if (!pausedRef.current) scrollHabilitada(1);
    }, 2800);
    return () => clearInterval(id);
  }, [habilitadaIndices]);

  function scroll(dir) { scrollHabilitada(dir); }

  return (
    <main className="flex-1">
      {/* Hero dinámico por temporada */}
      <section className="relative overflow-hidden min-h-[380px] sm:min-h-[440px] lg:min-h-[420px] flex items-center">
        <img
          key={t.heroBg}
          src={t.heroBg}
          alt={t.nombre}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className={`absolute inset-0 bg-gradient-to-r ${t.heroOverlay}`} />
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-xl">
            <span className={`inline-block ${t.badgeColor} font-bold text-xs px-3 py-1 rounded-full mb-4 uppercase tracking-widest`}>
              {t.badgeText}
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-4">
              {t.heroTitle.replace(t.heroTitleHighlight, '')}
              <span className={t.heroHighlightColor}>{t.heroTitleHighlight}</span>
            </h1>
            <p className="text-gray-200 text-base sm:text-lg mb-8 max-w-md">
              {t.heroSubtitle}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to={t.id?.startsWith('custom-') ? `/categoria/${t.id}` : t.ctaLink}
                className={`${t.ctaBg} font-bold px-5 py-2.5 sm:px-8 sm:py-4 rounded-full text-sm sm:text-base flex items-center justify-center gap-2 transition-colors shadow-lg`}
              >
                {t.ctaText}
                <ArrowRight size={18} />
              </Link>
              <a
                href={waLink(t.ctaWa)}
                target="_blank"
                rel="noreferrer"
                className="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white font-bold px-5 py-2.5 sm:px-8 sm:py-4 rounded-full text-sm sm:text-base flex items-center justify-center gap-2 transition-colors border border-white/40"
              >
                <MessageCircle size={16} />
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Carousel de temporadas — card central destacada */}
      <section
        className="py-10 bg-white overflow-hidden"
        onMouseEnter={() => { pausedRef.current = true; }}
        onMouseLeave={() => { pausedRef.current = false; }}
      >
        {/* Encabezado con controles */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
          <div className="flex flex-col items-center mb-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-black tracking-tight">Temporadas</h2>
            <div className="mt-2 h-[3px] w-24 bg-rojo" />
          </div>
          <div className="flex justify-end gap-2 -mt-8">
            <button onClick={() => scroll(-1)} className="w-9 h-9 border border-gray-300 flex items-center justify-center hover:border-black transition-colors" aria-label="Anterior">
              <ChevronLeft size={18} strokeWidth={2} />
            </button>
            <button onClick={() => scroll(1)} className="w-9 h-9 border border-gray-300 flex items-center justify-center hover:border-black transition-colors" aria-label="Siguiente">
              <ChevronRight size={18} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Track */}
        <div
          ref={carouselRef}
          className="flex overflow-x-auto scrollbar-hide"
          style={{ scrollBehavior: 'smooth' }}
        >
          {orderedTemporadas.map((tem, i) => {
            const isActive = i === activeIndex;
            const habilitada = habilitadaMap[tem.id] !== false;
            const photo = imageOverrides[tem.id]?.heroBg || tem.heroBg;
            const catLink = tem.id.startsWith('custom-') ? `/categoria/${tem.id}` : tem.ctaLink;
            const Wrapper = habilitada ? Link : 'div';
            const wrapperProps = habilitada ? { to: catLink } : {};
            return (
              <Wrapper
                key={tem.id}
                {...wrapperProps}
                onClick={() => goTo(i)}
                className={`flex-shrink-0 relative overflow-hidden ${!habilitada ? 'cursor-default' : ''}`}
                style={{ width: `${CARD_W}px`, height: '360px' }}
              >
                <img
                  src={photo}
                  alt={tem.nombre}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700"
                  style={{ transform: isActive ? 'scale(1)' : 'scale(1.04)' }}
                />
                {/* Overlay */}
                <div
                  className="absolute inset-0 transition-all duration-500"
                  style={{
                    background: !habilitada
                      ? 'rgba(0,0,0,0.72)'
                      : isActive
                        ? 'linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.1) 50%, transparent 100%)'
                        : 'rgba(0,0,0,0.55)',
                  }}
                />
                {/* Badge temporada inactiva */}
                {!habilitada && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
                    <span className="bg-white/15 backdrop-blur-sm border border-white/25 text-white/80 font-bold text-[10px] px-3 py-1 rounded-full uppercase tracking-widest">
                      Temporada no activa aún
                    </span>
                    <span className="text-white/60 font-bold text-sm mt-1">{tem.nombre}</span>
                  </div>
                )}
                {/* Texto card activa habilitada */}
                {habilitada && (
                  <>
                    <div
                      className="absolute bottom-0 left-0 right-0 p-5 transition-opacity duration-500"
                      style={{ opacity: isActive ? 1 : 0 }}
                    >
                      <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">{tem.badgeText}</p>
                      <div className="flex items-end justify-between gap-2">
                        <span className="text-white font-bold text-lg leading-tight">{tem.nombre}</span>
                        <span className="w-8 h-8 bg-amarillo flex items-center justify-center flex-shrink-0">
                          <ArrowRight size={14} strokeWidth={2.5} className="text-black" />
                        </span>
                      </div>
                    </div>
                    {!isActive && (
                      <div className="absolute bottom-5 left-5 right-5">
                        <span className="text-white/50 font-bold text-sm">{tem.nombre}</span>
                      </div>
                    )}
                  </>
                )}
              </Wrapper>
            );
          })}
        </div>

        {/* Dots indicadores */}
        <div className="flex justify-center gap-2 mt-5">
          {orderedTemporadas.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`h-1.5 transition-all duration-300 ${
                i === activeIndex ? 'w-6 bg-black' : 'w-1.5 bg-gray-300'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Productos destacados */}
      <section className="py-10 bg-crema">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex flex-col">
              <h2 className="text-2xl sm:text-3xl font-bold text-black flex items-center gap-2">
                Productos destacados <Heart size={20} strokeWidth={1.5} className="text-rojo" />
              </h2>
              <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
            </div>
            <Link
              to="/tienda"
              className="text-sm font-bold text-black flex items-center gap-1 hover:text-amarillo-dark transition-colors"
            >
              Ver todos <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {productosDestacados.map((p) => (
              <ProductCard key={p.id} producto={p} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA WhatsApp */}
      <section className="py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex flex-col items-center mb-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-black">
              ¿Buscas algo especial? <ShoppingBag size={22} strokeWidth={1.5} className="inline-block align-middle ml-1" />
            </h2>
            <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
          </div>
          <p className="text-gray-500 mb-6">Escríbenos por WhatsApp y te asesoramos personalmente</p>
          <a
            href={waLink('Hola, quiero más información sobre sus productos')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 sm:gap-3 bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-3 sm:px-10 sm:py-4 rounded-full text-sm sm:text-lg transition-colors shadow-lg"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            Comprar ahora por WhatsApp
          </a>
        </div>
      </section>

      {/* Juguetería Banner */}
      <section className="py-10 bg-crema">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl min-h-[220px] flex items-center">
            <img
              src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1400&q=80"
              alt="Juguetería"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-purple-900/85 via-purple-800/60 to-transparent" />
            <div className="relative z-10 px-8 py-10 max-w-lg">
              <span className="inline-block bg-amarillo text-black font-bold text-xs px-3 py-1 rounded-full mb-3 uppercase tracking-widest">
                Juguetería
              </span>
              <div className="flex flex-col mb-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Los mejores juguetes para los tuyos</h2>
                <div className="mt-2 h-[3px] w-20 bg-amarillo" />
              </div>
              <p className="text-gray-300 text-sm mb-6">Diversión garantizada para todas las edades. Calidad y seguridad en cada juguete.</p>
              <Link
                to="/jugueteria"
                className="inline-flex items-center gap-2 bg-amarillo hover:bg-amarillo-dark text-black font-bold px-6 py-3 rounded-full text-sm transition-colors shadow-lg"
              >
                Ver Juguetería <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-10 bg-amarillo-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              {
                icon: <Truck size={28} className="text-amarillo-dark" />,
                title: 'Envíos rápidos',
                desc: 'Recíbelo en la puerta de tu casa',
              },
              {
                icon: <ShieldCheck size={28} className="text-amarillo-dark" />,
                title: 'Compra segura',
                desc: 'Tus pagos siempre protegidos',
              },
              {
                icon: <Heart size={28} className="text-rojo" />,
                title: 'Hecho con amor',
                desc: 'Detalles que enamoran',
              },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-6 flex items-center gap-4 shadow-sm">
                <div className="bg-amarillo-light rounded-xl p-3 flex-shrink-0">{icon}</div>
                <div>
                  <p className="font-bold text-black">{title}</p>
                  <p className="text-sm text-gray-500">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
