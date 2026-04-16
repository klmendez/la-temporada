import { useState, useMemo } from 'react';
import { Truck, Palette, DollarSign, MessageCircle, SlidersHorizontal } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProximamentePage from '../components/ProximamentePage';
import { productasColombia, waLink } from '../data/products';
import { useTemporada } from '../context/TemporadaContext';

const STATIC_IDS_COL = new Set(productasColombia.map((p) => String(p.id)));
function getCats(p) {
  if (Array.isArray(p.categorias) && p.categorias.length) return p.categorias;
  if (p.categoria) return [p.categoria];
  return [];
}

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'camisetas', label: 'Camisetas' },
  { id: 'trofeos', label: 'Trofeos y Figuras' },
  { id: 'banderas', label: 'Banderas' },
  { id: 'accesorios', label: 'Accesorios Fan' },
  { id: 'decoracion', label: 'Decoración' },
];

export default function Colombia() {
  const { habilitadaMap, productos: firestoreProds } = useTemporada();
  const [filtro, setFiltro] = useState('todos');

  if (habilitadaMap['colombia'] === false) {
    return (
      <ProximamentePage
        nombre="Modo Mundial Colombia"
        heroBg="https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=1400&q=80"
        overlay="from-yellow-900/85 via-yellow-800/60 to-black/50"
        badge="Modo Mundial"
        badgeColor="bg-amarillo text-black"
      />
    );
  }

  const todosCol = useMemo(() => [
    ...productasColombia,
    ...firestoreProds.filter((p) => !STATIC_IDS_COL.has(String(p.id)) && getCats(p).includes('colombia')),
  ], [firestoreProds]);

  const productosFiltrados = useMemo(
    () => filtro === 'todos' ? todosCol : todosCol.filter((p) => p.tipo === filtro),
    [filtro, todosCol],
  );

  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="relative overflow-hidden flex items-end">
        <img
          src="/modo-mundial-hero.png"
          alt="Modo Mundial ¡Vamos Colombia!"
          className="w-full h-auto object-cover block"
        />
        {/* Botón sobre la imagen */}
        <div className="absolute top-[80%] left-[8%]">
          <a
            href="#coleccion"
            className="inline-flex items-center gap-1 sm:gap-2 bg-amarillo hover:bg-amarillo-dark text-black font-bold px-4 py-1.5 sm:px-9 sm:py-4 rounded-full text-xs sm:text-base transition-colors shadow-lg"
          >
            Ver colección
          </a>
        </div>
      </section>

      {/* Catálogo con filtros */}
      <section id="coleccion" className="py-10 bg-crema scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Encabezado */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-black">Colección Colombia</h2>
              <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
              <p className="text-gray-500 text-sm mt-1">
                {productosFiltrados.length} producto{productosFiltrados.length !== 1 ? 's' : ''} encontrado{productosFiltrados.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Filtros */}
          <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
            <SlidersHorizontal size={16} className="text-gray-400 flex-shrink-0" />
            {FILTROS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFiltro(f.id)}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-bold transition-colors ${
                  filtro === f.id
                    ? 'bg-black text-amarillo'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-black'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Grid de productos */}
          {productosFiltrados.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {productosFiltrados.map((p) => (
                <ProductCard key={p.id} producto={p} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-4xl mb-3">🇨🇴</p>
              <p className="font-bold text-black text-lg mb-1">Sin productos en esta categoría</p>
              <p className="text-gray-500 text-sm">Pronto añadiremos más</p>
            </div>
          )}
        </div>
      </section>

      {/* CTA central */}
      <section className="py-8 bg-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <a
            href={waLink('Hola, quiero información sobre la Colección Colombia')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 sm:gap-3 bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-3 sm:px-10 sm:py-4 rounded-full text-sm sm:text-lg transition-colors shadow-lg"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            Comprar por WhatsApp
          </a>
        </div>
      </section>

      {/* CTA banner */}
      <section className="py-12 bg-gradient-to-r from-amarillo to-amarillo-dark">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex flex-col items-center mb-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-black">Pide la tuya hoy y vive el mundial al máximo</h2>
            <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
          </div>
          <p className="text-black/70 mb-8">Envíos rápidos a toda Colombia</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {[
              { icon: <Truck size={24} />, title: 'Envíos rápidos', desc: 'Recíbelo en la puerta de tu casa' },
              { icon: <Palette size={24} />, title: 'Diseños únicos', desc: 'Estilo para apoyar a tu selección' },
              { icon: <DollarSign size={24} />, title: 'Precios accesibles', desc: 'Calidad a buen precio' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="bg-white/60 rounded-2xl p-4 flex items-center gap-3">
                <div className="text-black">{icon}</div>
                <div className="text-left">
                  <p className="font-bold text-black text-sm">{title}</p>
                  <p className="text-xs text-black/70">{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <a
            href={waLink('Hola, quiero información sobre la Colección Colombia')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 sm:gap-3 bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-3 sm:px-10 sm:py-4 rounded-full text-sm sm:text-lg transition-colors shadow-lg"
          >
            <MessageCircle size={20} />
            Comprar ahora por WhatsApp
          </a>
        </div>
      </section>
    </main>
  );
}
