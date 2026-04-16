import { Link } from 'react-router-dom';
import { Clock, ArrowLeft, MessageCircle, Sparkles } from 'lucide-react';
import { waLink } from '../data/products';

export default function ProximamentePage({ nombre, heroBg, overlay = 'from-black/85 via-black/60 to-black/40', badge, badgeColor = 'bg-amarillo text-black' }) {
  return (
    <main className="flex-1 relative min-h-[calc(100vh-64px)] flex items-center justify-center overflow-hidden">
      {/* Background */}
      {heroBg && (
        <img
          src={heroBg}
          alt={nombre}
          className="absolute inset-0 w-full h-full object-cover scale-105"
          style={{ filter: 'blur(3px)' }}
        />
      )}
      {!heroBg && (
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900" />
      )}
      <div className={`absolute inset-0 bg-gradient-to-b ${overlay}`} />

      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white/5 animate-pulse"
            style={{
              width: `${60 + i * 40}px`,
              height: `${60 + i * 40}px`,
              top: `${10 + i * 14}%`,
              left: `${5 + i * 16}%`,
              animationDelay: `${i * 0.4}s`,
              animationDuration: `${2.5 + i * 0.5}s`,
            }}
          />
        ))}
      </div>

      {/* Back button */}
      <div className="absolute top-6 left-4 sm:left-8 z-20">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm font-bold transition-colors bg-white/10 hover:bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full"
        >
          <ArrowLeft size={15} /> Inicio
        </Link>
      </div>

      {/* Content */}
      <div className="relative z-10 text-center px-6 max-w-lg mx-auto">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/20 shadow-2xl">
              <Clock size={36} className="text-white" strokeWidth={1.5} />
            </div>
            <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-amarillo flex items-center justify-center animate-bounce">
              <Sparkles size={12} className="text-black" />
            </div>
          </div>
        </div>

        {/* Badge */}
        {(badge || nombre) && (
          <span className={`inline-block ${badgeColor} font-bold text-xs px-4 py-1.5 rounded-full uppercase tracking-widest mb-5 shadow-lg`}>
            {badge || nombre}
          </span>
        )}

        {/* Heading */}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight mb-3">
          Temporada<br />
          <span className="text-amarillo">aún no activa</span>
        </h1>

        {/* Divider */}
        <div className="flex items-center justify-center gap-3 my-4">
          <div className="h-px w-12 bg-white/30" />
          <div className="w-1.5 h-1.5 rounded-full bg-amarillo animate-pulse" />
          <div className="h-px w-12 bg-white/30" />
        </div>

        {/* Subtitle */}
        <p className="text-white/75 text-base sm:text-lg leading-relaxed mb-8">
          Pronto lo estará.<br />
          Estamos preparando algo increíble para ti.
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <a
            href={waLink(`Hola, quiero que me avisen cuando esté disponible la temporada: ${nombre}`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold px-6 py-3.5 rounded-full text-sm transition-colors shadow-lg"
          >
            <MessageCircle size={17} />
            Avisarme por WhatsApp
          </a>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white font-bold px-6 py-3.5 rounded-full text-sm transition-colors border border-white/30"
          >
            <ArrowLeft size={15} />
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
