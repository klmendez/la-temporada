import { createContext, useContext, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  function agregarAlCarrito(producto, talla = null) {
    setItems((prev) => {
      const key = `${producto.id}-${talla ?? ''}`;
      const exists = prev.find((i) => i.key === key);
      if (exists) {
        return prev.map((i) => i.key === key ? { ...i, cantidad: i.cantidad + 1 } : i);
      }
      return [...prev, { key, producto, talla, cantidad: 1, nota: '' }];
    });
    setDrawerOpen(true);
  }

  function eliminarDelCarrito(key) {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }

  function cambiarCantidad(key, delta) {
    setItems((prev) =>
      prev
        .map((i) => i.key === key ? { ...i, cantidad: Math.max(1, i.cantidad + delta) } : i)
    );
  }

  function cambiarTalla(key, nuevaTalla) {
    setItems((prev) => {
      const item = prev.find((i) => i.key === key);
      if (!item) return prev;
      const newKey = `${item.producto.id}-${nuevaTalla ?? ''}`;
      if (newKey === key) return prev;
      const exists = prev.find((i) => i.key === newKey);
      if (exists) {
        return prev
          .filter((i) => i.key !== key)
          .map((i) => i.key === newKey ? { ...i, cantidad: i.cantidad + item.cantidad } : i);
      }
      return prev.map((i) => i.key === key ? { ...i, talla: nuevaTalla, key: newKey } : i);
    });
  }

  function cambiarNota(key, nota) {
    setItems((prev) => prev.map((i) => i.key === key ? { ...i, nota } : i));
  }

  function vaciarCarrito() {
    setItems([]);
  }

  const totalItems = items.reduce((s, i) => s + i.cantidad, 0);

  return (
    <CartContext.Provider value={{
      items, drawerOpen, setDrawerOpen,
      agregarAlCarrito, eliminarDelCarrito,
      cambiarCantidad, cambiarTalla, cambiarNota, vaciarCarrito,
      totalItems,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
