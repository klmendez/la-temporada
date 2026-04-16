export const WA_NUMBER = '573135707125';

export function waLink(message) {
  return `https://api.whatsapp.com/send?phone=${WA_NUMBER}&text=${encodeURIComponent(message)}`;
}

export const categorias = [
  { id: 'san-valentin', label: 'San Valentín', desc: 'Detalles únicos para esa persona especial', path: '/san-valentin', photo: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=600&q=80' },
  { id: 'colombia', label: 'Modo Mundial', desc: 'Apoya a Colombia con estilo', path: '/colombia', photo: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=600&q=80' },
  { id: 'dia-virgen', label: 'Día de la Virgen', desc: 'Detalles de fe y devoción', path: '/dia-virgen', photo: 'https://images.unsplash.com/photo-1567016526105-22da7c13161a?w=600&q=80' },
  { id: 'halloween', label: 'Halloween', desc: 'Disfraces y accesorios terroríficos', path: '/halloween', photo: 'https://images.unsplash.com/photo-1509557965875-b88c97052f0e?w=600&q=80' },
  { id: 'dia-madre', label: 'Día de la Madre', desc: 'Celebra a mamá con amor', path: '/dia-de-la-madre', photo: 'https://images.unsplash.com/photo-1512428813834-c702c7702b78?w=600&q=80' },
  { id: 'dia-mujer', label: 'Día de la Mujer', desc: 'Homenaje a cada mujer especial', path: '/dia-mujer', photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&q=80' },
  { id: 'navidad', label: 'Navidad', desc: 'Regalos especiales para compartir', path: '/navidad', photo: 'https://images.unsplash.com/photo-1512389142860-9c449e58a543?w=600&q=80' },
  { id: 'todos', label: 'Ver todo', desc: 'Explora toda nuestra colección', path: '/tienda', photo: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&q=80' },
];

export const productasColombia = [
  // ── Camisetas ──
  {
    id: 10,
    nombre: 'Camiseta Retro Colombia Tricolor Negra',
    precio: 85000,
    imagen: '/mundial/negro.png',
    categoria: 'colombia',
    tipo: 'camisetas',
    tallas: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    id: 11,
    nombre: 'Camiseta Conmemorativa Colombia Blanca Edición 100',
    precio: 90000,
    imagen: '/mundial/blanco.png',
    categoria: 'colombia',
    tipo: 'camisetas',
    tallas: ['XS', 'S', 'M', 'L', 'XL'],
  },
  {
    id: 12,
    nombre: 'Camiseta Selección Colombia Amarilla Oficial Tipo Jugador',
    precio: 120000,
    imagen: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=400&q=80',
    categoria: 'colombia',
    tipo: 'camisetas',
    tallas: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    id: 13,
    nombre: 'Camiseta Colombia Dama Edición Tricolor',
    precio: 85000,
    imagen: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80',
    categoria: 'colombia',
    tipo: 'camisetas',
    tallas: ['XS', 'S', 'M', 'L'],
  },
  {
    id: 14,
    nombre: 'Camiseta Colombia Hombre Edición Tricolor',
    precio: 85000,
    imagen: 'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=400&q=80',
    categoria: 'colombia',
    tipo: 'camisetas',
    tallas: ['S', 'M', 'L', 'XL', 'XXL'],
  },
  {
    id: 15,
    nombre: 'Camiseta Colombia Azul Diseño Exclusivo',
    precio: 90000,
    imagen: '/mundial/azul.png',
    categoria: 'colombia',
    tipo: 'camisetas',
    tallas: ['S', 'M', 'L', 'XL'],
  },
  // ── Trofeos y Figuras ──
  {
    id: 16,
    nombre: 'Trofeo Copa Mundial Premium',
    precio: 150000,
    imagen: 'https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?w=400&q=80',
    categoria: 'colombia',
    tipo: 'trofeos',
  },
  {
    id: 17,
    nombre: 'Figura Coleccionable Messi',
    precio: 65000,
    imagen: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=400&q=80',
    categoria: 'colombia',
    tipo: 'trofeos',
  },
  {
    id: 171,
    nombre: 'Figura Coleccionable Cristiano Ronaldo',
    precio: 65000,
    imagen: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=400&q=80',
    categoria: 'colombia',
    tipo: 'trofeos',
  },
  {
    id: 172,
    nombre: 'Figura Coleccionable Mbappé',
    precio: 65000,
    imagen: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=400&q=80',
    categoria: 'colombia',
    tipo: 'trofeos',
  },
  // ── Banderas ──
  {
    id: 18,
    nombre: 'Bandera Colombia Oficial con Escudo Alta Definición',
    precio: 45000,
    imagen: 'https://images.unsplash.com/photo-1558618047-3c8c76c90278?w=400&q=80',
    categoria: 'colombia',
    tipo: 'banderas',
  },
  {
    id: 19,
    nombre: 'Bandera Colombia Clásica Sin Escudo',
    precio: 30000,
    imagen: 'https://images.unsplash.com/photo-1580130379624-3a069adbffc5?w=400&q=80',
    categoria: 'colombia',
    tipo: 'banderas',
  },
  {
    id: 20,
    nombre: 'Bandera Colombia Pequeña',
    precio: 15000,
    imagen: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&q=80',
    categoria: 'colombia',
    tipo: 'banderas',
  },
  // ── Accesorios Fan ──
  {
    id: 21,
    nombre: 'Gorro Vikingo Colombia Tricolor Edición Fan',
    precio: 25000,
    imagen: 'https://images.unsplash.com/photo-1543087903-1ac2364a7672?w=400&q=80',
    categoria: 'colombia',
    tipo: 'accesorios',
  },
  {
    id: 22,
    nombre: 'Peluca Afro Tricolor Colombia Hincha Pro',
    precio: 18000,
    imagen: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&q=80',
    categoria: 'colombia',
    tipo: 'accesorios',
  },
  {
    id: 23,
    nombre: 'Gafas Colombia Tricolor Estilo Pixel Fan Edition',
    precio: 12000,
    imagen: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=400&q=80',
    categoria: 'colombia',
    tipo: 'accesorios',
  },
  {
    id: 24,
    nombre: 'Pintucaritas Tricolor Colombia Stick Hincha',
    precio: 8000,
    imagen: 'https://images.unsplash.com/photo-1596609548086-85bbf8ddb6b9?w=400&q=80',
    categoria: 'colombia',
    tipo: 'accesorios',
  },
  {
    id: 25,
    nombre: 'Bufanda Colombia Oficial Tricolor Fan',
    precio: 28000,
    imagen: 'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?w=400&q=80',
    categoria: 'colombia',
    tipo: 'accesorios',
  },
  {
    id: 26,
    nombre: 'Sombrero Tricolor Colombia Tipo Carnaval',
    precio: 22000,
    imagen: 'https://images.unsplash.com/photo-1534215754734-18e55d13e346?w=400&q=80',
    categoria: 'colombia',
    tipo: 'accesorios',
  },
  {
    id: 27,
    nombre: 'Sombrero Colombia Tricolor con Balones Edición Premium',
    precio: 32000,
    imagen: 'https://images.unsplash.com/photo-1529926706528-db9e5010cd8e?w=400&q=80',
    categoria: 'colombia',
    tipo: 'accesorios',
  },
  // ── Decoración ──
  {
    id: 28,
    nombre: 'Guirnalda Banderas del Mundo 12 Metros Decorativa',
    precio: 20000,
    imagen: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=400&q=80',
    categoria: 'colombia',
    tipo: 'decoracion',
  },
];

export const productosMadre = [
  {
    id: 20,
    nombre: 'Detalle para Mamá',
    precio: 149000,
    imagen: 'https://images.unsplash.com/photo-1512428813834-c702c7702b78?w=400&q=80',
  },
  {
    id: 21,
    nombre: 'Arreglo Girasoles',
    precio: 179000,
    imagen: 'https://images.unsplash.com/photo-1553531087-b30b8e5f9b05?w=400&q=80',
  },
  {
    id: 22,
    nombre: 'Vela Aromática',
    precio: 45000,
    imagen: 'https://images.unsplash.com/photo-1602607144468-02636bdf27e8?w=400&q=80',
  },
  {
    id: 23,
    nombre: 'Taza Personalizada',
    precio: 35000,
    imagen: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&q=80',
  },
];

export const productosJugueteria = [
  {
    id: 30,
    nombre: 'Set de Arte Infantil',
    precio: 65000,
    imagen: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80',
  },
  {
    id: 31,
    nombre: 'Peluche Gigante',
    precio: 89000,
    imagen: 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=400&q=80',
  },
  {
    id: 32,
    nombre: 'Juego de Mesa Familiar',
    precio: 75000,
    imagen: 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?w=400&q=80',
  },
  {
    id: 33,
    nombre: 'Kit Construcción',
    precio: 120000,
    imagen: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=400&q=80',
  },
];

export function getAllProductos() {
  const all = [...productasColombia, ...productosMadre, ...productosJugueteria];
  return all.filter((p, i, arr) => arr.findIndex((x) => String(x.id) === String(p.id)) === i);
}

export function getProductoById(id) {
  return getAllProductos().find((p) => String(p.id) === String(id)) || null;
}

function pickRandom(arr, n = 2) {
  return [...arr].sort(() => Math.random() - 0.5).slice(0, n);
}

export function getProductosDestacados(habilitadaMap = {}) {
  const pool = [];
  if (habilitadaMap['colombia'] !== false) pool.push(...pickRandom(productasColombia, 2));
  if (habilitadaMap['dia-madre'] !== false) pool.push(...pickRandom(productosMadre, 2));
  if (habilitadaMap['jugueteria'] !== false) pool.push(...pickRandom(productosJugueteria, 2));
  return pool.filter((p, i, arr) => arr.findIndex((x) => String(x.id) === String(p.id)) === i);
}

export function formatPrecio(precio) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  }).format(precio);
}
