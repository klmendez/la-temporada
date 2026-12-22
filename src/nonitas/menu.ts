export type Product = {
  id?: string
  imageUrl?: string | null
  /** Identificador estable (sku): nombre de la foto y clave del carrito. */
  photo: string
  name: string
  category: string
  /** 0 = precio por confirmar con la tienda. */
  price: number
  description: string
}

/** Fotos de ejemplo de la web anterior, mientras llegan las fotos reales. */
const stock = (id: string) => `https://images.unsplash.com/${id}?w=600&q=80`

const navidad = (photo: string, name: string): Product => ({
  photo,
  name,
  category: 'Navidad',
  price: 0,
  description: '',
})

export const products: Product[] = [
  navidad('gorro-rojo-clasico', 'Gorro navideño rojo'),
  navidad('gorro-rojo-felpa', 'Gorro navideño rojo de felpa'),
  navidad('gorro-rojo-largo', 'Gorro navideño rojo largo'),
  navidad('gorro-rojo-reno', 'Gorro rojo con cuernos de reno'),
  navidad('gorro-reno', 'Gorro de reno'),
  navidad('gorro-blanco-reno', 'Gorro blanco con cuernos'),
  navidad('gorro-verde', 'Gorro navideño verde'),
  navidad('gorro-verde-luces', 'Gorro verde con luces y cuernos'),
  navidad('gorro-grinch', 'Gorro navideño con diseño verde'),
  navidad('gorro-tejido-rojo-verde', 'Gorro tejido rojo y verde'),
  navidad('gorro-tejido-verde', 'Gorro tejido verde con copos'),
  navidad('accesorio-verde', 'Accesorio navideño verde'),

  { photo: 'camiseta-negra', category: 'Camisetas Colombia', name: 'Camiseta Retro Colombia Tricolor Negra', price: 85000, description: 'Tallas S a XXL.' },
  { photo: 'camiseta-blanca-100', category: 'Camisetas Colombia', name: 'Camiseta Conmemorativa Colombia Blanca Edición 100', price: 90000, description: 'Tallas XS a XL.' },
  { photo: 'camiseta-azul', category: 'Camisetas Colombia', name: 'Camiseta Colombia Azul Diseño Exclusivo', price: 90000, description: 'Tallas S a XL.' },
  { photo: 'camiseta-amarilla-jugador', category: 'Camisetas Colombia', name: 'Camiseta Selección Colombia Amarilla Oficial Tipo Jugador', price: 120000, description: 'Tallas S a XXL.', imageUrl: stock('photo-1517466787929-bc90951d0974') },
  { photo: 'camiseta-dama-blanca', category: 'Camisetas Colombia', name: 'Camiseta Colombia Dama Edición Tricolor', price: 85000, description: 'Tallas XS a L.' },
  { photo: 'camiseta-hombre-tricolor', category: 'Camisetas Colombia', name: 'Camiseta Colombia Hombre Edición Tricolor', price: 85000, description: 'Tallas S a XXL.', imageUrl: stock('photo-1562157873-818bc0726f68') },

  { photo: 'trofeo-copa', category: 'Trofeos y figuras', name: 'Trofeo Copa Mundial Premium', price: 150000, description: '', imageUrl: stock('photo-1567427017947-545c5f8d16ad') },
  { photo: 'figura-messi', category: 'Trofeos y figuras', name: 'Figura Coleccionable Messi', price: 65000, description: '', imageUrl: stock('photo-1606107557195-0e29a4b5b4aa') },
  { photo: 'figura-cristiano', category: 'Trofeos y figuras', name: 'Figura Coleccionable Cristiano Ronaldo', price: 65000, description: '', imageUrl: stock('photo-1606107557195-0e29a4b5b4aa') },
  { photo: 'figura-mbappe', category: 'Trofeos y figuras', name: 'Figura Coleccionable Mbappé', price: 65000, description: '', imageUrl: stock('photo-1606107557195-0e29a4b5b4aa') },

  { photo: 'bandera-escudo', category: 'Banderas', name: 'Bandera Colombia Oficial con Escudo Alta Definición', price: 45000, description: '', imageUrl: stock('photo-1558618047-3c8c76c90278') },
  { photo: 'bandera-clasica', category: 'Banderas', name: 'Bandera Colombia Clásica Sin Escudo', price: 30000, description: '', imageUrl: stock('photo-1580130379624-3a069adbffc5') },
  { photo: 'bandera-pequena', category: 'Banderas', name: 'Bandera Colombia Pequeña', price: 15000, description: '', imageUrl: stock('photo-1530103862676-de8c9debad1d') },

  { photo: 'gorro-vikingo', category: 'Accesorios de hincha', name: 'Gorro Vikingo Colombia Tricolor Edición Fan', price: 25000, description: '', imageUrl: stock('photo-1543087903-1ac2364a7672') },
  { photo: 'peluca-afro', category: 'Accesorios de hincha', name: 'Peluca Afro Tricolor Colombia Hincha Pro', price: 18000, description: '', imageUrl: stock('photo-1516450360452-9312f5e86fc7') },
  { photo: 'gafas-pixel', category: 'Accesorios de hincha', name: 'Gafas Colombia Tricolor Estilo Pixel Fan Edition', price: 12000, description: '', imageUrl: stock('photo-1511499767150-a48a237f0083') },
  { photo: 'pintucaritas', category: 'Accesorios de hincha', name: 'Pintucaritas Tricolor Colombia Stick Hincha', price: 8000, description: '', imageUrl: stock('photo-1596609548086-85bbf8ddb6b9') },
  { photo: 'bufanda', category: 'Accesorios de hincha', name: 'Bufanda Colombia Oficial Tricolor Fan', price: 28000, description: '', imageUrl: stock('photo-1520903920243-00d872a2d1c9') },
  { photo: 'sombrero-carnaval', category: 'Accesorios de hincha', name: 'Sombrero Tricolor Colombia Tipo Carnaval', price: 22000, description: '', imageUrl: stock('photo-1534215754734-18e55d13e346') },
  { photo: 'sombrero-balones', category: 'Accesorios de hincha', name: 'Sombrero Colombia Tricolor con Balones Edición Premium', price: 32000, description: '', imageUrl: stock('photo-1529926706528-db9e5010cd8e') },
  { photo: 'guirnalda-banderas', category: 'Accesorios de hincha', name: 'Guirnalda Banderas del Mundo 12 Metros Decorativa', price: 20000, description: '', imageUrl: stock('photo-1533174072545-7a4b6ad7a6c3') },

  { photo: 'detalle-mama', category: 'Día de la Madre', name: 'Detalle para Mamá', price: 149000, description: '', imageUrl: stock('photo-1512428813834-c702c7702b78') },
  { photo: 'arreglo-girasoles', category: 'Día de la Madre', name: 'Arreglo Girasoles', price: 179000, description: '', imageUrl: stock('photo-1553531087-b30b8e5f9b05') },
  { photo: 'vela-aromatica', category: 'Día de la Madre', name: 'Vela Aromática', price: 45000, description: '', imageUrl: stock('photo-1602607144468-02636bdf27e8') },
  { photo: 'taza-personalizada', category: 'Día de la Madre', name: 'Taza Personalizada', price: 35000, description: '', imageUrl: stock('photo-1514228742587-6b1558fcca3d') },

  // Juguetería de Navidad, tomada de los videos de la tienda (diciembre de 2026).
  { photo: 'peluche-gato-interactivo', category: 'Juguetería', name: 'Gato de peluche interactivo', price: 100000, description: 'Al prenderlo camina, canta y baila. Pelaje blanco y capa rosada de encaje.' },
  { photo: 'peluche-capibara-gigante', category: 'Juguetería', name: 'Capibara de peluche gigante', price: 80000, description: 'Grande y suave, para llevar a la cama o decorar el cuarto.' },
  { photo: 'peluche-vaca-rosada', category: 'Juguetería', name: 'Vaquita de peluche rosada', price: 60000, description: 'Suavecita para abrazar. También la tenemos en café.' },
  { photo: 'peluche-vaca-cafe', category: 'Juguetería', name: 'Vaquita de peluche café', price: 60000, description: 'Suavecita para abrazar. También la tenemos en rosado.' },
  { photo: 'peluche-stitch', category: 'Juguetería', name: 'Peluche Stitch que respira', price: 0, description: 'Peluche que simula la respiración. Lo tenemos azul (Stitch) y rosado (Ángel).' },
  { photo: 'perrito-paw-paw', category: 'Juguetería', name: 'Perrito Paw Paw Puppy', price: 0, description: 'Perrito de peluche que camina, mueve la cola y hace sonidos.' },
  { photo: 'kit-arte-maletin', category: 'Juguetería', name: 'Kit de arte en maletín', price: 70000, description: 'Trae colores, marcadores, pinceles, acuarelas y más.' },
  { photo: 'kit-maquillaje', category: 'Juguetería', name: 'Kit de maquillaje infantil', price: 0, description: 'Desde $50.000.' },
  { photo: 'squishy-antiestres', category: 'Juguetería', name: 'Squishy antiestrés', price: 0, description: 'Pequeños y grandes, desde $10.000 hasta $50.000 según el tamaño.' },
  { photo: 'bloques-construccion', category: 'Juguetería', name: 'Bloques de construcción', price: 0, description: 'En tamaño pequeño, mediano y grande, desde $10.000.', imageUrl: '/temporada/carta/catalogo-bloques-construccion.webp' },
  { photo: 'pistola-hidrogel', category: 'Juguetería', name: 'Pistola de hidrogel M416', price: 0, description: 'En tamaño pequeño, mediano y grande, desde $60.000 hasta $120.000.', imageUrl: '/temporada/carta/catalogo-juguete-hidrogel.webp' },
]
export const categories = [
  ...Array.from(new Set(products.map((p) => p.category))),
]
export const money = (value: number) => `$${value.toLocaleString('es-CO')}`
/** Precio para mostrar: los productos sin precio se confirman con la tienda. */
export const priceLabel = (value: number) => value > 0 ? money(value) : 'Precio por confirmar'
export const hasPendingPrice = (lines: { product: { price: number } }[]) =>
  lines.some(({ product }) => !(product.price > 0))
/** Total que incluye productos sin precio: se muestra lo conocido y se avisa lo pendiente. */
export const totalLabel = (value: number, pending: boolean) =>
  pending ? (value > 0 ? `${money(value)} + por confirmar` : 'Por confirmar') : money(value)

export function photoUrl(product: Product) {
  const path = product.imageUrl || (products.some(({ photo, imageUrl }) => photo === product.photo && !imageUrl)
    ? `/temporada/carta/${product.photo}.webp`
    : '/temporada/logo.webp')
  return path.startsWith('/temporada/')
    ? `${import.meta.env?.BASE_URL ?? '/'}${path.slice(1)}`
    : path
}
