import { useMemo } from 'react';
import { Heart, MessageCircle, Gift, Star, Flower2 } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProximamentePage from '../components/ProximamentePage';
import { productosMadre, waLink } from '../data/products';
import { useTemporada } from '../context/TemporadaContext';

const STATIC_IDS_MADRE = new Set(productosMadre.map((p) => String(p.id)));
function getCats(p) {
  if (Array.isArray(p.categorias) && p.categorias.length) return p.categorias;
  if (p.categoria) return [p.categoria];
  return [];
}

export default function DiaDeLaMadre() {
  const { habilitadaMap, productos: firestoreProds } = useTemporada();

  if (habilitadaMap['dia-madre'] === false) {
    return (
      <ProximamentePage
        nombre="Día de la Madre"
        heroBg="https://images.unsplash.com/photo-1512428813834-c702c7702b78?w=1400&q=80"
        overlay="from-pink-900/85 via-pink-800/60 to-black/50"
        badge="Día de la Madre"
        badgeColor="bg-rojo text-white"
      />
    );
  }

  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="relative overflow-hidden min-h-[420px] lg:min-h-[500px] flex items-center">
        <img
          src="https://images.unsplash.com/photo-1512428813834-c702c7702b78?w=1200&q=80"
          alt="Día de la Madre"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-pink-900/80 via-pink-800/50 to-transparent" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-xl">
            <span className="inline-block bg-rojo text-white font-bold text-xs px-3 py-1 rounded-full mb-4 uppercase tracking-widest">
              <Flower2 size={13} strokeWidth={1.5} className="inline-block mr-1" />Día de la Madre
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-4">
              Celebra a mamá con{' '}
              <span className="text-amarillo">amor</span>{' '}
              <Heart size={32} strokeWidth={1.5} className="inline-block text-rojo align-middle" />
            </h1>
            <p className="text-gray-200 text-lg mb-8">
              Detalles únicos para la mujer más especial de tu vida. Hazle sentir lo mucho que la quieres.
            </p>
            <a
              href={waLink('Hola, quiero información sobre los detalles para el Día de la Madre')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-rojo hover:bg-rojo-dark text-white font-bold px-5 py-2.5 sm:px-8 sm:py-4 rounded-full text-sm sm:text-base transition-colors shadow-lg"
            >
              <Heart size={18} />
              Ver detalles para mamá
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-8 bg-pink-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: <Gift size={24} className="text-rojo" />, title: 'Regalos únicos', desc: 'Seleccionados con amor' },
              { icon: <Star size={24} className="text-amarillo-dark" />, title: 'Calidad premium', desc: 'Para la mujer especial' },
              { icon: <Heart size={24} className="text-rojo" />, title: 'Hecho con amor', desc: 'Cada detalle importa' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-5 flex items-center gap-4 shadow-sm">
                <div className="bg-pink-100 rounded-xl p-3 flex-shrink-0">{icon}</div>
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
            <h2 className="text-2xl sm:text-3xl font-bold text-black">Detalles para Mamá</h2>
            <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
          </div>
          <p className="text-gray-500 mb-8">Encuentra el regalo perfecto para sorprenderla</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {useMemo(() => [
              ...productosMadre,
              ...firestoreProds.filter((p) => !STATIC_IDS_MADRE.has(String(p.id)) && getCats(p).includes('dia-madre')),
            ], [firestoreProds]).map((p) => (
              <ProductCard key={p.id} producto={p} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 bg-gradient-to-r from-pink-100 to-rojo/10">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="flex flex-col items-center mb-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-black">¿No encuentras lo que buscas?</h2>
            <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
          </div>
          <p className="text-gray-500 mb-6">
            Escríbenos y creamos un detalle personalizado para mamá
          </p>
          <a
            href={waLink('Hola, quiero un detalle personalizado para el Día de la Madre')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 sm:gap-3 bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-3 sm:px-10 sm:py-4 rounded-full text-sm sm:text-lg transition-colors shadow-lg"
          >
            <MessageCircle size={20} />
            Pide tu detalle personalizado
          </a>
        </div>
      </section>
    </main>
  );
}
