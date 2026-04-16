import { useState, useMemo } from 'react';
import { ShoppingBag } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { productasColombia, productosMadre, productosJugueteria } from '../data/products';
import { useTemporada } from '../context/TemporadaContext';

function getCats(p) {
  if (Array.isArray(p.categorias) && p.categorias.length) return p.categorias;
  if (p.categoria) return [p.categoria];
  return ['general'];
}

const STATIC_TEMPORADAS = [
  { id: 'colombia',   label: 'Colombia',        productos: productasColombia   },
  { id: 'dia-madre',  label: 'Día de la Madre',  productos: productosMadre      },
  { id: 'jugueteria', label: 'Juguetería',       productos: productosJugueteria },
];

const STATIC_IDS = new Set(
  [...productasColombia, ...productosMadre, ...productosJugueteria].map((p) => String(p.id))
);

export default function Tienda() {
  const { habilitadaMap, productos: firestoreProds, temporadas } = useTemporada();
  const [filtro, setFiltro] = useState('todos');

  const activas = useMemo(
    () => STATIC_TEMPORADAS.filter((tp) => habilitadaMap[tp.id] !== false),
    [habilitadaMap],
  );

  const todos = useMemo(() => {
    const staticAll = activas
      .flatMap((tp) => tp.productos.map((p) => ({ ...p, _temporada: tp.id })))
      .filter((p, i, arr) => arr.findIndex((x) => String(x.id) === String(p.id)) === i);
    const fsAll = firestoreProds
      .filter((p) => !STATIC_IDS.has(String(p.id)))
      .map((p) => ({ ...p, _temporada: getCats(p)[0] }));
    return [...staticAll, ...fsAll];
  }, [activas, firestoreProds]);

  const FILTROS = useMemo(() => {
    const base = [{ id: 'todos', label: 'Todos' }];
    const baseIds = new Set(['todos']);
    // All non-hidden temporadas in order
    temporadas
      .filter((t) => habilitadaMap[t.id] !== false)
      .forEach((t) => {
        if (!baseIds.has(t.id)) {
          baseIds.add(t.id);
          base.push({ id: t.id, label: t.nombre });
        }
      });
    return base;
  }, [temporadas, habilitadaMap]);

  const filtrados = useMemo(
    () => filtro === 'todos' ? todos : todos.filter((p) => getCats(p).includes(filtro) || p._temporada === filtro),
    [filtro, todos],
  );

  return (
    <main className="flex-1">
      {/* Header */}
      <section className="bg-black text-white py-14 text-center">
        <div className="flex flex-col items-center mb-3">
          <h1 className="text-4xl sm:text-5xl font-bold flex items-center gap-3">Nuestra Tienda <ShoppingBag size={36} strokeWidth={1.5} /></h1>
          <div className="mt-2 h-[3px] w-20 bg-rojo" />
        </div>
        <p className="text-gray-400 text-lg max-w-lg mx-auto">
          Encuentra el detalle perfecto para cada ocasión
        </p>
      </section>

      {/* Filtros */}
      <section className="bg-white py-6 sticky top-[64px] lg:top-[80px] z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFiltro(f.id)}
                className={`flex-shrink-0 px-5 py-2 rounded-full text-sm font-bold transition-colors ${
                  filtro === f.id
                    ? 'bg-black text-amarillo'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Productos */}
      <section className="py-10 bg-crema">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-gray-500 text-sm mb-6">{filtrados.length} productos encontrados</p>
          {filtrados.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filtrados.map((p) => (
                <ProductCard key={p.id} producto={p} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <ShoppingBag size={48} strokeWidth={1.5} className="mx-auto mb-4 text-gray-300" />
              <p className="font-bold text-black text-xl mb-2">No hay productos en esta categoría</p>
              <p className="text-gray-500">Pronto añadiremos más productos</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
