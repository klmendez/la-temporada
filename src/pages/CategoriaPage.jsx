import { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingBag, MessageCircle, ArrowLeft } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { useTemporada } from '../context/TemporadaContext';
import { waLink } from '../data/products';

function getCats(p) {
  if (Array.isArray(p.categorias) && p.categorias.length) return p.categorias;
  if (p.categoria) return [p.categoria];
  return [];
}

export default function CategoriaPage() {
  const { id } = useParams();
  const { temporadas, habilitadaMap, productos: firestoreProds, imageOverrides } = useTemporada();

  const temporada = useMemo(
    () => temporadas.find((t) => t.id === id) || null,
    [temporadas, id],
  );

  const productos = useMemo(
    () => firestoreProds.filter((p) => getCats(p).includes(id)),
    [firestoreProds, id],
  );

  if (!temporada) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center py-20 px-4 text-center">
        <p className="text-4xl mb-4">🔍</p>
        <h1 className="text-2xl font-bold text-black mb-2">Categoría no encontrada</h1>
        <p className="text-gray-500 mb-6">Esta temporada no existe o fue eliminada.</p>
        <Link to="/tienda" className="bg-black text-amarillo font-bold px-6 py-3 rounded-full hover:bg-gray-900 transition-colors">
          Ver tienda
        </Link>
      </main>
    );
  }

  const heroBg = imageOverrides[id]?.heroBg || temporada.heroBg;
  const habilitada = habilitadaMap[id] !== false;

  if (!habilitada) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center min-h-[60vh] px-4 text-center relative overflow-hidden">
        {heroBg && (
          <>
            <img src={heroBg} alt={temporada.nombre} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/70" />
          </>
        )}
        <div className="relative z-10 flex flex-col items-center gap-4">
          <span className={`${temporada.badgeColor || 'bg-amarillo text-black'} font-bold text-xs px-3 py-1 rounded-full uppercase tracking-widest`}>
            {temporada.badgeText || temporada.nombre}
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">{temporada.nombre}</h1>
          <p className="text-white/70 max-w-sm">Esta temporada no está activa aún. ¡Vuelve pronto!</p>
          <Link to="/tienda" className="mt-2 bg-amarillo hover:bg-amarillo-dark text-black font-bold px-6 py-3 rounded-full transition-colors">
            Ver tienda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="relative overflow-hidden min-h-[300px] sm:min-h-[380px] flex items-center">
        {heroBg ? (
          <>
            <img src={heroBg} alt={temporada.nombre} className="absolute inset-0 w-full h-full object-cover" />
            <div className={`absolute inset-0 bg-gradient-to-r ${temporada.heroOverlay || 'from-black/80 via-black/50 to-transparent'}`} />
          </>
        ) : (
          <div className="absolute inset-0 bg-black" />
        )}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-xl">
            {temporada.badgeText && (
              <span className={`inline-block ${temporada.badgeColor || 'bg-amarillo text-black'} font-bold text-xs px-3 py-1 rounded-full mb-4 uppercase tracking-widest`}>
                {temporada.badgeText}
              </span>
            )}
            <h1 className="text-3xl sm:text-5xl font-bold text-white leading-tight mb-3">
              {temporada.heroTitle || temporada.nombre}
            </h1>
            {temporada.heroSubtitle && (
              <p className="text-gray-200 text-base sm:text-lg mb-6 max-w-md">{temporada.heroSubtitle}</p>
            )}
            {temporada.ctaWa && (
              <a
                href={waLink(temporada.ctaWa)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white font-bold px-5 py-2.5 rounded-full text-sm transition-colors border border-white/40"
              >
                <MessageCircle size={16} />
                Consultar por WhatsApp
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Catálogo */}
      <section className="py-10 bg-crema">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-black">{temporada.nombre}</h2>
              <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
              <p className="text-gray-500 text-sm mt-1">
                {productos.length} producto{productos.length !== 1 ? 's' : ''} encontrado{productos.length !== 1 ? 's' : ''}
              </p>
            </div>
            <Link
              to="/tienda"
              className="inline-flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-black transition-colors"
            >
              <ArrowLeft size={15} /> Ver toda la tienda
            </Link>
          </div>

          {productos.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {productos.map((p) => (
                <ProductCard key={p.id} producto={p} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <ShoppingBag size={48} strokeWidth={1.5} className="mx-auto mb-4 text-gray-300" />
              <p className="font-bold text-black text-xl mb-2">Próximamente</p>
              <p className="text-gray-500 mb-6">Estamos preparando los productos para esta temporada.</p>
              {temporada.ctaWa && (
                <a
                  href={waLink(temporada.ctaWa)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 bg-black text-amarillo font-bold px-6 py-3 rounded-full hover:bg-gray-900 transition-colors"
                >
                  <MessageCircle size={16} />
                  Preguntar disponibilidad
                </a>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
