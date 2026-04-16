import { MessageCircle, Phone, MapPin, Clock } from 'lucide-react';
import { waLink } from '../data/products';

export default function Contacto() {
  return (
    <main className="flex-1 bg-crema">
      {/* Header */}
      <section className="bg-black text-white py-14 text-center">
        <div className="flex flex-col items-center mb-3">
          <h1 className="text-4xl sm:text-5xl font-bold">Contáctanos</h1>
          <div className="mt-2 h-[3px] w-20 bg-rojo" />
        </div>
        <p className="text-gray-400 text-lg max-w-lg mx-auto">
          Estamos aquí para ayudarte. Escríbenos por WhatsApp o redes sociales.
        </p>
      </section>

      <section className="py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Contact info */}
            <div className="space-y-5">
              <div className="flex flex-col mb-1">
                <h2 className="text-2xl font-bold text-black">Información de contacto</h2>
                <div className="mt-1.5 h-[3px] w-20 bg-rojo" />
              </div>

              {[
                {
                  icon: <MessageCircle size={22} className="text-green-500" />,
                  title: 'WhatsApp',
                  desc: '+57 300 000 0000',
                  action: (
                    <a
                      href={waLink('Hola, quiero más información sobre sus productos')}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-bold text-green-600 hover:text-green-700 mt-1 inline-block"
                    >
                      Enviar mensaje →
                    </a>
                  ),
                },
                {
                  icon: <Clock size={22} className="text-amarillo-dark" />,
                  title: 'Horarios de atención',
                  desc: 'Lunes a Sábado: 9am – 7pm',
                },
                {
                  icon: <MapPin size={22} className="text-rojo" />,
                  title: 'Ubicación',
                  desc: 'Colombia',
                },
              ].map(({ icon, title, desc, action }) => (
                <div key={title} className="bg-white rounded-2xl p-5 flex gap-4 shadow-sm">
                  <div className="bg-gray-50 rounded-xl p-3 h-fit">{icon}</div>
                  <div>
                    <p className="font-bold text-black">{title}</p>
                    <p className="text-gray-500 text-sm">{desc}</p>
                    {action}
                  </div>
                </div>
              ))}

              {/* Social */}
              <div className="bg-white rounded-2xl p-5 shadow-sm">
                <p className="font-bold text-black mb-4">Redes Sociales</p>
                <div className="flex gap-4">
                  <a
                    href="https://instagram.com"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold px-4 py-2 rounded-full text-sm hover:opacity-90 transition-opacity"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                    Instagram
                  </a>
                  <a
                    href="https://facebook.com"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-full text-sm hover:opacity-90 transition-opacity"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                    Facebook
                  </a>
                </div>
              </div>
            </div>

            {/* WhatsApp CTA */}
            <div className="flex flex-col gap-6">
              <div className="bg-green-50 border-2 border-green-200 rounded-3xl p-8 text-center flex flex-col items-center gap-4">
                <div className="bg-green-500 text-white rounded-full w-16 h-16 flex items-center justify-center">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-black">¿Tienes dudas?</h3>
                  <p className="text-gray-600 text-sm mt-1">
                    Escríbenos directamente por WhatsApp, te respondemos rápido
                  </p>
                </div>
                <a
                  href={waLink('Hola, tengo una consulta sobre sus productos')}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 sm:py-4 rounded-2xl flex items-center justify-center gap-2 transition-colors text-sm sm:text-base"
                >
                  <MessageCircle size={20} />
                  Escribir por WhatsApp
                </a>
              </div>

              {/* Quick questions */}
              <div className="bg-white rounded-2xl p-6 shadow-sm">
                <p className="font-bold text-black mb-4">Preguntas rápidas:</p>
                <div className="flex flex-col gap-2">
                  {[
                    '¿Cuánto cuesta el envío?',
                    '¿Hacen pedidos personalizados?',
                    '¿Cuáles son los métodos de pago?',
                  ].map((q) => (
                    <a
                      key={q}
                      href={waLink(`Hola, quiero saber: ${q}`)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-gray-700 border border-gray-200 rounded-xl px-4 py-3 hover:border-green-400 hover:bg-green-50 transition-colors flex items-center justify-between"
                    >
                      {q}
                      <span className="text-green-500 text-xs font-bold">→ WA</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
