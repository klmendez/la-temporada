export const BRAND_NAME = "La Temporada";
// La Temporada aún no tiene redes ni dirección publicadas: complétalas aquí cuando existan.
export const INSTAGRAM = "";
export const INSTAGRAM_URL = "";
export const WHATSAPP_PHONE = "3135707125";
export const NEQUI_PHONE = import.meta.env.VITE_TEMPORADA_NEQUI_PHONE?.trim() ?? "";

export function paymentMethodLabel(method: string) {
  return method === "Transferencia" && NEQUI_PHONE ? `Transferencia · Nequi ${NEQUI_PHONE}` : method;
}
export const BUSINESS_ADDRESS = "La tienda te confirma el punto de entrega";
export const BUSINESS_MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS_ADDRESS)}`;

export const waLink = (msg: string) =>
  `https://api.whatsapp.com/send?phone=57${WHATSAPP_PHONE}&text=${encodeURIComponent(msg)}`;

export const BUSINESS_HOURS = {
  weekdays: "Lun - Sáb: 9:00 a.m. - 7:00 p.m.",
  weekend: "Dom: cerrado",
};

// % de descuento automático que se aplica cuando la fecha del pedido coincide
// con el cumpleaños guardado del cliente. Ajusta este número para cambiarlo.
export const BIRTHDAY_DISCOUNT_PERCENT = 15;

// Umbrales para marcar clientes como VIP o inactivos en el panel de admin.
export const VIP_MIN_PEDIDOS = 5;
export const VIP_MIN_GASTADO = 200000;
export const INACTIVE_DAYS_THRESHOLD = 30;
