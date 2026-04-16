import { Heart, Star, Users, Award, Gift, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Nosotros() {
  return (
    <main className="flex-1">
      {/* Hero */}
      <section className="bg-black text-white py-16 text-center">
        <div className="max-w-3xl mx-auto px-4">
          <span className="inline-block bg-amarillo text-black font-bold text-xs px-3 py-1 rounded-full mb-4 uppercase tracking-widest">
            Nuestra historia
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">
            Somos <span className="text-amarillo">La Temporada</span>
          </h1>
          <p className="text-gray-400 text-lg leading-relaxed">
            Nacimos con una misión: hacer que cada fecha especial sea aún más memorable
            con detalles llenos de amor y estilo.
          </p>
        </div>
      </section>

      {/* Story */}
      <section className="py-14 bg-crema">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div>
              <div className="flex flex-col mb-4">
                <h2 className="text-3xl font-bold text-black">Detalles que hacen momentos{' '}<span className="text-rojo italic">especiales</span> <Heart size={24} strokeWidth={1.5} className="inline-block text-rojo align-middle" /></h2>
                <div className="mt-2 h-[3px] w-20 bg-rojo" />
              </div>
              <p className="text-gray-600 leading-relaxed mb-4">
                En La Temporada encontrarás todo lo que necesitas para celebrar cada época
                del año con estilo. Desde camisetas de la selección hasta detalles para
                el Día de la Madre, tenemos algo para cada momento.
              </p>
              <p className="text-gray-600 leading-relaxed mb-6">
                Somos un negocio colombiano comprometido con la calidad, los precios
                justos y el amor por cada detalle. Cada producto que ofrecemos está
                elegido cuidadosamente para que puedas sorprender a las personas que más
                quieres.
              </p>
              <Link
                to="/contacto"
                className="inline-flex items-center gap-2 bg-amarillo hover:bg-amarillo-dark text-black font-bold px-4 py-2 sm:px-6 sm:py-3 rounded-full text-sm sm:text-base transition-colors"
              >
                Contáctanos
              </Link>
            </div>
            <div className="rounded-3xl overflow-hidden shadow-xl">
              <img
                src="https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&q=80"
                alt="La Temporada"
                className="w-full h-72 object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-14 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center mb-10">
            <h2 className="text-3xl font-bold text-black">Nuestros valores</h2>
            <div className="mt-2 h-[3px] w-20 bg-rojo" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: <Heart size={28} className="text-rojo" />,
                title: 'Amor',
                desc: 'Cada producto está elegido con cariño y dedicación',
                bg: 'bg-red-50',
              },
              {
                icon: <Star size={28} className="text-amarillo-dark" />,
                title: 'Calidad',
                desc: 'Solo ofrecemos productos de excelente calidad',
                bg: 'bg-yellow-50',
              },
              {
                icon: <Users size={28} className="text-blue-500" />,
                title: 'Comunidad',
                desc: 'Somos parte de tu historia y tus celebraciones',
                bg: 'bg-blue-50',
              },
              {
                icon: <Award size={28} className="text-green-500" />,
                title: 'Confianza',
                desc: 'Transparencia y honestidad en cada transacción',
                bg: 'bg-green-50',
              },
            ].map(({ icon, title, desc, bg }) => (
              <div key={title} className={`${bg} rounded-2xl p-6 text-center flex flex-col items-center gap-3`}>
                <div className="bg-white rounded-xl p-3 shadow-sm">{icon}</div>
                <p className="font-bold text-black text-lg">{title}</p>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 bg-amarillo-light">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="flex flex-col items-center mb-4">
            <h2 className="text-3xl font-bold text-black">¿Listo para encontrar tu detalle especial? <Gift size={26} strokeWidth={1.5} className="inline-block align-middle ml-1" /></h2>
            <div className="mt-2 h-[3px] w-20 bg-rojo" />
          </div>
          <p className="text-gray-600 mb-6">
            Explora nuestra tienda y encuentra el regalo perfecto para cada ocasión
          </p>
          <Link
            to="/tienda"
            className="inline-flex items-center gap-2 bg-black text-amarillo font-bold px-5 py-2.5 sm:px-8 sm:py-4 rounded-full text-sm sm:text-base hover:bg-gray-900 transition-colors"
          >
            Ver toda la tienda
          </Link>
        </div>
      </section>
    </main>
  );
}
