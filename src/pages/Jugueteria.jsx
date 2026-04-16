import { useMemo } from 'react';
import { Star, Smile, MessageCircle, Zap } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProximamentePage from '../components/ProximamentePage';
import { productosJugueteria, waLink } from '../data/products';
import { useTemporada } from '../context/TemporadaContext';

const STATIC_IDS_JUG = new Set(productosJugueteria.map((p) => String(p.id)));
function getCats(p) {
  if (Array.isArray(p.categorias) && p.categorias.length) return p.categorias;
  if (p.categoria) return [p.categoria];
  return [];
}

export default function Jugueteria() {
  const { habilitadaMap, productos: firestoreProds } = useTemporada();

  if (habilitadaMap['jugueteria'] === false) {
    return (
      <ProximamentePage
        nombre="Juguetería"
        heroBg="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1400&q=80"
        overlay="from-purple-900/85 via-purple-800/60 to-black/50"
        badge="Juguetería"
        badgeColor="bg-amarillo text-black"
      />
    );
  }

  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="relative overflow-hidden min-h-[420px] lg:min-h-[500px] flex items-center">
        <img
          src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=80"
          alt="Juguetería"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/80 via-purple-800/50 to-transparent" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-xl">
            <span className="inline-block bg-amarillo text-black font-bold text-xs px-3 py-1 rounded-full mb-4 uppercase tracking-widest">
              Juguetería
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-4">
              Juguetes que{' '}
              <span className="text-amarillo">hacen sonreír</span>
            </h1>
            <p className="text-gray-200 text-lg mb-8">
              Los mejores juguetes para los niños y niñas más especiales de tu vida.
            </p>
            <a
              href={waLink('Hola, quiero información sobre la sección de Juguetería')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-amarillo hover:bg-amarillo-dark text-black font-bold px-5 py-2.5 sm:px-8 sm:py-4 rounded-full text-sm sm:text-base transition-colors shadow-lg"
            >
              <Smile size={18} />
              Ver juguetes
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-8 bg-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: <Star size={24} className="text-amarillo-dark" />, title: 'Calidad garantizada', desc: 'Juguetes seguros y duraderos' },
              { icon: <Zap size={24} className="text-purple-500" />, title: 'Diversión asegurada', desc: 'Horas de entretenimiento' },
              { icon: <Smile size={24} className="text-rojo" />, title: 'Para todas las edades', desc: 'Bebés, niños y adolescentes' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-5 flex items-center gap-4 shadow-sm">
                <div className="bg-purple-100 rounded-xl p-3 flex-shrink-0">{icon}</div>
                <div>
                  <p className="font-bold text-black">{title}</p>
                  <p className="text-sm text-gray-500">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Productos */}
      <section className="py-12 bg-crema">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col mb-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-black">Nuestros Juguetes</h2>
            <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
          </div>
          <p className="text-gray-500 mb-8">Selección especial de los más populares</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {useMemo(() => [
              ...productosJugueteria,
              ...firestoreProds.filter((p) => !STATIC_IDS_JUG.has(String(p.id)) && getCats(p).includes('jugueteria')),
            ], [firestoreProds]).map((p) => (
              <ProductCard key={p.id} producto={p} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 bg-gradient-to-r from-purple-50 to-amarillo-light">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="flex flex-col items-center mb-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-black">¿Buscas un juguete específico?</h2>
            <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
          </div>
          <p className="text-gray-500 mb-6">
            Cuéntanos qué necesitas y lo conseguimos para ti
          </p>
          <a
            href={waLink('Hola, estoy buscando un juguete específico, ¿pueden ayudarme?')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 sm:gap-3 bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-3 sm:px-10 sm:py-4 rounded-full text-sm sm:text-lg transition-colors shadow-lg"
          >
            <MessageCircle size={20} />
            Consultar por WhatsApp
          </a>
        </div>
      </section>
    </main>
  );
}
