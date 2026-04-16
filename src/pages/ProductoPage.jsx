import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Heart, ArrowLeft, ZoomIn, X, ShoppingCart, Check } from 'lucide-react';
import { getProductoById, formatPrecio } from '../data/products';
import { useCart } from '../context/CartContext';
import { useTemporada } from '../context/TemporadaContext';

function getOpciones(p) {
  if (p?.tallas?.length) return p.tallas;
  const v = p?.variantes?.find((v) => v.nombre?.toLowerCase().includes('talla')) || p?.variantes?.[0];
  return v?.opciones?.length ? v.opciones : null;
}

export default function ProductoPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { productos: firestoreProds } = useTemporada();

  const producto = useMemo(
    () => getProductoById(id) || firestoreProds.find((p) => p.id === id) || null,
    [id, firestoreProds],
  );

  const fotos = producto?.fotos?.length ? producto.fotos : producto ? [producto.imagen] : [];
  const opciones = getOpciones(producto);

  const [mainIdx, setMainIdx] = useState(0);
  const [liked, setLiked] = useState(false);
  const [selectedTalla, setSelectedTalla] = useState(opciones?.[0] || null);
  const [zoomed, setZoomed] = useState(false);
  const [added, setAdded] = useState(false);
  const { agregarAlCarrito } = useCart();

  function handleAgregar() {
    agregarAlCarrito(producto, selectedTalla);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  if (!producto) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center py-20 px-4">
        <p className="text-4xl mb-4">🔍</p>
        <h1 className="text-2xl font-bold text-black mb-2">Producto no encontrado</h1>
        <p className="text-gray-500 mb-6">Es posible que haya sido removido o el enlace sea incorrecto.</p>
        <Link to="/" className="bg-black text-amarillo font-bold px-6 py-3 rounded-full hover:bg-gray-900 transition-colors">
          Volver al inicio
        </Link>
      </main>
    );
  }

  function prev() { setMainIdx((i) => (i - 1 + fotos.length) % fotos.length); }
  function next() { setMainIdx((i) => (i + 1) % fotos.length); }

  return (
    <main className="flex-1 bg-crema">
      {/* Breadcrumb / Back */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-black transition-colors"
        >
          <ArrowLeft size={16} /> Volver
        </button>
      </div>

      {/* Main content */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">

          {/* ── Galería ── */}
          <div className="flex flex-col gap-3">
            {/* Imagen principal */}
            <div className="relative bg-white rounded-2xl overflow-hidden aspect-square shadow-sm group">
              <img
                src={fotos[mainIdx]}
                alt={`${producto.nombre} - foto ${mainIdx + 1}`}
                className="w-full h-full object-contain transition-opacity duration-300"
              />
              {/* Zoom button */}
              <button
                onClick={() => setZoomed(true)}
                className="absolute top-3 right-3 bg-white/80 backdrop-blur-sm rounded-full p-2 shadow opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ZoomIn size={16} className="text-black" />
              </button>
              {/* Nav arrows (only if multiple fotos) */}
              {fotos.length > 1 && (
                <>
                  <button
                    onClick={prev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm rounded-full p-2 shadow hover:bg-white transition-colors"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={next}
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/80 backdrop-blur-sm rounded-full p-2 shadow hover:bg-white transition-colors"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
              {/* Dot indicators */}
              {fotos.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {fotos.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setMainIdx(i)}
                      className={`rounded-full transition-all duration-300 ${i === mainIdx ? 'w-5 h-1.5 bg-black' : 'w-1.5 h-1.5 bg-gray-300'}`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {fotos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {fotos.map((foto, i) => (
                  <button
                    key={i}
                    onClick={() => setMainIdx(i)}
                    className={`flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 transition-all bg-white ${
                      i === mainIdx ? 'border-black' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={foto} alt={`thumb ${i + 1}`} className="w-full h-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Info del producto ── */}
          <div className="flex flex-col gap-5 lg:sticky lg:top-24">
            {/* Badge categoría */}
            {producto.tipo && (
              <span className="inline-flex w-fit bg-amarillo text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-widest capitalize">
                {producto.tipo}
              </span>
            )}

            {/* Título */}
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-black leading-tight">{producto.nombre}</h1>
              <div className="mt-2 h-[3px] w-16 bg-rojo" />
            </div>

            {/* Precio */}
            <p className="text-3xl font-bold text-black">{formatPrecio(producto.precio)}</p>

            {/* Descripción */}
            {producto.descripcion && (
              <p className="text-gray-500 text-sm leading-relaxed">{producto.descripcion}</p>
            )}

            {/* Tallas / variante */}
            {opciones && (
              <div>
                <p className="text-xs font-bold text-gray-600 uppercase tracking-widest mb-2">
                  {producto.variantes?.[0]?.nombre || 'Talla'}: <span className="text-black">{selectedTalla}</span>
                </p>
                <div className="flex gap-2 flex-wrap">
                  {opciones.map((t) => (
                    <button
                      key={t}
                      onClick={() => setSelectedTalla(t)}
                      className={`min-w-[3rem] h-10 px-3 rounded-xl border-2 font-bold text-sm transition-colors ${
                        selectedTalla === t
                          ? 'bg-black text-amarillo border-black'
                          : 'border-gray-200 text-gray-600 hover:border-black bg-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Acciones */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={handleAgregar}
                className={`flex-1 flex items-center justify-center gap-2 font-bold py-4 rounded-2xl text-base transition-all duration-200 shadow-lg ${
                  added ? 'bg-green-500 text-white' : 'bg-amarillo hover:bg-amarillo-dark text-black'
                }`}
              >
                {added ? <><Check size={20} /> ¡Agregado al carrito!</> : <><ShoppingCart size={20} /> Agregar al carrito</>}
              </button>
              <button
                onClick={() => setLiked(!liked)}
                className={`flex items-center justify-center gap-2 border-2 font-bold py-4 px-5 rounded-2xl transition-colors ${
                  liked ? 'border-rojo bg-red-50 text-rojo' : 'border-gray-200 text-gray-500 hover:border-rojo hover:text-rojo bg-white'
                }`}
              >
                <Heart size={18} className={liked ? 'fill-rojo' : ''} />
              </button>
            </div>

            <p className="text-xs text-gray-400">
              Envíos a toda Colombia · Personaliza tu pedido en el carrito
            </p>
          </div>
        </div>
      </section>

      {/* Lightbox zoom */}
      {zoomed && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setZoomed(false)}
        >
          <button className="absolute top-4 right-4 text-white/80 hover:text-white">
            <X size={28} />
          </button>
          <img
            src={fotos[mainIdx]}
            alt={producto.nombre}
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </main>
  );
}
