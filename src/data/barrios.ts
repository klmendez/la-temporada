export type Barrio = {
  id: string;
  name: string;
  price: number | null;
};

/**
 * Barrios y tarifas de domicilio. Vacío hasta confirmar la ciudad y las tarifas de La Temporada:
 * mientras tanto la tienda ofrece «Es otro barrio» y la tarifa queda por confirmar.
 * Formato: { id: "centro", name: "Centro", price: 5000 } (`price: null` = por confirmar).
 */
export const BARRIOS: Barrio[] = [];
