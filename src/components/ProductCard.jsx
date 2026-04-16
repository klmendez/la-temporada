import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Check } from 'lucide-react';
import { formatPrecio } from '../data/products';
import { useCart } from '../context/CartContext';

function getOpciones(producto) {
  if (producto.tallas?.length) return producto.tallas;
  const tallaVar = producto.variantes?.find(v => v.nombre?.toLowerCase().includes('talla'));
  if (tallaVar?.opciones?.length) return tallaVar.opciones;
  if (producto.variantes?.[0]?.opciones?.length) return producto.variantes[0].opciones;
  return null;
}

export default function ProductCard({ producto }) {
  const [liked, setLiked] = useState(false);
  const opciones = getOpciones(producto);
  const [selectedTalla, setSelectedTalla] = useState(opciones?.[0] || null);
  const [added, setAdded] = useState(false);
  const { agregarAlCarrito } = useCart();

  function handleAgregar() {
    agregarAlCarrito(producto, selectedTalla);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 flex flex-col">
      {/* Image */}
      <Link to={`/producto/${producto.id}`} className="relative overflow-hidden aspect-square bg-white block">
        <img
          src={producto.imagen}
          alt={producto.nombre}
          className="w-full h-full object-contain hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        <button
          onClick={(e) => { e.preventDefault(); setLiked(!liked); }}
          aria-label="Favorito"
          className="absolute top-3 right-3 bg-white rounded-full w-8 h-8 flex items-center justify-center shadow-md hover:scale-110 transition-transform"
        >
          <Heart size={16} className={liked ? 'fill-rojo text-rojo' : 'text-gray-400'} />
        </button>
      </Link>

      {/* Info */}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <Link to={`/producto/${producto.id}`} className="hover:underline">
          <h3 className="font-bold text-black text-sm leading-tight">{producto.nombre}</h3>
        </Link>

        {/* Tallas / variante */}
        {opciones && (
          <div className="flex gap-1 flex-wrap">
            {opciones.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedTalla(t)}
                className={`text-xs px-2 py-0.5 rounded border font-semibold transition-colors ${
                  selectedTalla === t
                    ? 'bg-black text-amarillo border-black'
                    : 'border-gray-300 text-gray-600 hover:border-black'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        <p className="font-bold text-black text-base mt-auto">{formatPrecio(producto.precio)}</p>

        <button
          onClick={handleAgregar}
          className={`mt-1 font-bold text-sm py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all duration-200 ${
            added
              ? 'bg-green-500 text-white'
              : 'bg-amarillo hover:bg-amarillo-dark text-black'
          }`}
        >
          {added ? <><Check size={15} /> ¡Agregado!</> : <><ShoppingCart size={15} /> Agregar</>}
        </button>
      </div>
    </div>
  );
}
