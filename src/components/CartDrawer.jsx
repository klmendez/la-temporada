import { useState } from 'react';
import { X, Plus, Minus, Trash2, ShoppingCart, Package, ArrowRight, ArrowLeft, MapPin, Loader2, CheckCircle2, CreditCard } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useCart } from '../context/CartContext';
import { formatPrecio, WA_NUMBER } from '../data/products';

const FORMAS_PAGO = ['Nequi', 'Transferencia', 'Efectivo'];

function generarNumeroOrden() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rand = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `ORD-${rand}`;
}

const EMPTY_FORM = { nombres: '', celular: '', direccion: '', coordenadas: null, mapsLink: '', formaPago: 'Nequi' };

export default function CartDrawer() {
  const {
    items, drawerOpen, setDrawerOpen,
    eliminarDelCarrito, cambiarCantidad, cambiarTalla, cambiarNota, vaciarCarrito,
  } = useCart();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [locLoading, setLocLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);

  const total = items.reduce((s, i) => s + i.producto.precio * i.cantidad, 0);

  function handleClose() {
    setDrawerOpen(false);
    if (done) { setStep(1); setForm(EMPTY_FORM); setDone(null); }
  }

  function handleBack() { setStep(1); }

  function setField(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function detectarUbicacion() {
    if (!navigator.geolocation) return;
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const link = `https://maps.google.com/?q=${lat},${lng}`;
        setForm((f) => ({ ...f, coordenadas: { lat, lng }, mapsLink: link }));
        setLocLoading(false);
      },
      () => setLocLoading(false),
      { timeout: 10000 },
    );
  }

  async function handleSubmit() {
    if (!form.nombres.trim() || !form.celular.trim() || !form.direccion.trim()) return;
    setSubmitting(true);
    const numeroOrden = generarNumeroOrden();

    const pedidoData = {
      numeroOrden,
      items: items.map((i) => ({
        nombre: i.producto.nombre,
        imagen: i.producto.imagen,
        precio: i.producto.precio,
        talla: i.talla || null,
        cantidad: i.cantidad,
        nota: i.nota || '',
      })),
      total,
      cliente: {
        nombres: form.nombres.trim(),
        celular: form.celular.trim(),
        direccion: form.direccion.trim(),
        coordenadas: form.coordenadas || null,
        mapsLink: form.mapsLink || '',
      },
      formaPago: form.formaPago,
      estado: 'no_pagado',
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(db, 'pedidos'), pedidoData);
    } catch (_) {}

    const lineas = items.map((i) => {
      const talla = i.talla ? ` | Talla: ${i.talla}` : '';
      const nota = i.nota ? ` | Pers: ${i.nota}` : '';
      return `• ${i.producto.nombre}${talla} x${i.cantidad}${nota} → ${formatPrecio(i.producto.precio * i.cantidad)}`;
    });

    const ubicLine = form.mapsLink ? `\n📍 Ubicación: ${form.mapsLink}` : '';
    const nequiLine = form.formaPago === 'Nequi' || form.formaPago === 'Transferencia'
      ? `\n📲 Enviar pago a Nequi: *${WA_NUMBER.replace('57', '')}*` : '';

    const msg = [
      `🧾 *NUEVO PEDIDO ${numeroOrden}*`,
      '',
      `📦 *Productos:*`,
      ...lineas,
      '',
      `💰 *Total: ${formatPrecio(total)}*`,
      '',
      `👤 *Datos del cliente:*`,
      `Nombre: ${form.nombres.trim()}`,
      `Celular: ${form.celular.trim()}`,
      `Dirección: ${form.direccion.trim()}${ubicLine}`,
      '',
      `💳 *Forma de pago:* ${form.formaPago}${nequiLine}`,
      '',
      `⚠️ *Estado:* ❌ NO PAGADO`,
    ].join('\n');

    const waUrl = `https://api.whatsapp.com/send?phone=${WA_NUMBER}&text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank');

    vaciarCarrito();
    setDone(numeroOrden);
    setSubmitting(false);
  }

  const canSubmit = form.nombres.trim() && form.celular.trim() && form.direccion.trim();

  return (
    <>
      {drawerOpen && (
        <div className="fixed inset-0 bg-black/40 z-40" onClick={handleClose} />
      )}

      <div className={`fixed top-0 right-0 h-full w-full max-w-md bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2">
            {step === 2 && !done && (
              <button onClick={handleBack} className="p-1.5 hover:bg-gray-100 rounded-full transition-colors mr-1">
                <ArrowLeft size={18} />
              </button>
            )}
            {done ? <CheckCircle2 size={20} className="text-green-500" /> : <ShoppingCart size={20} strokeWidth={2} />}
            <h2 className="font-bold text-black text-lg">
              {done ? '¡Pedido enviado!' : step === 1 ? 'Mi carrito' : 'Datos de entrega'}
            </h2>
            {step === 1 && items.length > 0 && (
              <span className="bg-amarillo text-black text-xs font-bold px-2 py-0.5 rounded-full">
                {items.reduce((s, i) => s + i.cantidad, 0)}
              </span>
            )}
          </div>
          <button onClick={handleClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Step indicators */}
        {!done && (
          <div className="flex px-5 pt-3 pb-1 gap-2 flex-shrink-0">
            {[1, 2].map((s) => (
              <div key={s} className={`flex-1 h-1 rounded-full transition-colors ${step >= s ? 'bg-black' : 'bg-gray-200'}`} />
            ))}
          </div>
        )}

        {/* ── DONE screen ── */}
        {done && (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-8 gap-4">
            <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center">
              <CheckCircle2 size={44} className="text-green-500" strokeWidth={1.5} />
            </div>
            <div>
              <p className="font-bold text-black text-xl mb-1">¡Pedido registrado!</p>
              <p className="text-gray-500 text-sm">Tu número de orden es</p>
              <p className="font-bold text-2xl text-black mt-1 tracking-widest">{done}</p>
            </div>
            <p className="text-gray-400 text-sm">Revisamos tu WhatsApp para confirmar el pago y coordinar el envío.</p>
            <button
              onClick={handleClose}
              className="mt-2 bg-black text-amarillo font-bold px-8 py-3 rounded-2xl hover:bg-gray-900 transition-colors"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* ── STEP 1: Cart items ── */}
        {!done && step === 1 && (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center gap-4 py-16">
                  <Package size={52} strokeWidth={1.2} className="text-gray-300" />
                  <p className="font-bold text-gray-400 text-lg">Tu carrito está vacío</p>
                  <p className="text-gray-400 text-sm">Agrega productos para continuar</p>
                </div>
              ) : (
                items.map((item) => (
                  <div key={item.key} className="bg-gray-50 rounded-2xl p-3 flex flex-col gap-3">
                    <div className="flex gap-3">
                      <img src={item.producto.imagen} alt={item.producto.nombre}
                        className="w-16 h-16 object-contain bg-white rounded-xl flex-shrink-0 border border-gray-100" />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-black text-sm leading-tight">{item.producto.nombre}</p>
                        {item.talla && (
                          <span className="inline-block mt-1 text-xs font-semibold bg-black text-amarillo px-2 py-0.5 rounded-full">
                            Talla {item.talla}
                          </span>
                        )}
                        <p className="font-bold text-black text-sm mt-1">{formatPrecio(item.producto.precio * item.cantidad)}</p>
                      </div>
                      <button onClick={() => eliminarDelCarrito(item.key)}
                        className="p-1.5 text-gray-400 hover:text-rojo hover:bg-red-50 rounded-lg transition-colors self-start">
                        <Trash2 size={15} />
                      </button>
                    </div>
                    {item.producto.tallas?.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-gray-500">Talla:</span>
                        {item.producto.tallas.map((t) => (
                          <button key={t} onClick={() => cambiarTalla(item.key, t)}
                            className={`text-xs px-2.5 py-1 rounded-lg border font-bold transition-colors ${item.talla === t ? 'bg-black text-amarillo border-black' : 'border-gray-300 text-gray-600 hover:border-black bg-white'}`}>
                            {t}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-500 mr-1">Cantidad:</span>
                      <button onClick={() => cambiarCantidad(item.key, -1)}
                        className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:border-black transition-colors">
                        <Minus size={12} />
                      </button>
                      <span className="font-bold text-black w-6 text-center text-sm">{item.cantidad}</span>
                      <button onClick={() => cambiarCantidad(item.key, +1)}
                        className="w-7 h-7 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:border-black transition-colors">
                        <Plus size={12} />
                      </button>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-gray-500 block mb-1">Personalización (opcional)</label>
                      <input type="text" value={item.nota} onChange={(e) => cambiarNota(item.key, e.target.value)}
                        placeholder="Ej: nombre bordado, color especial…"
                        className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-black transition-colors bg-white" />
                    </div>
                  </div>
                ))
              )}
            </div>
            {items.length > 0 && (
              <div className="border-t border-gray-100 px-5 py-5 flex flex-col gap-3 bg-white flex-shrink-0">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-500 text-sm">Total estimado</span>
                  <span className="font-bold text-black text-xl">{formatPrecio(total)}</span>
                </div>
                <button onClick={() => setStep(2)}
                  className="w-full bg-black text-amarillo font-bold py-4 rounded-2xl flex items-center justify-center gap-2 text-sm transition-colors hover:bg-gray-900 shadow-lg">
                  Continuar al pago <ArrowRight size={16} />
                </button>
                <button onClick={vaciarCarrito} className="text-xs text-gray-400 hover:text-rojo transition-colors text-center font-semibold">
                  Vaciar carrito
                </button>
              </div>
            )}
          </>
        )}

        {/* ── STEP 2: Customer data ── */}
        {!done && step === 2 && (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">

              {/* Nombres */}
              <div>
                <label className="text-xs font-bold text-gray-600 uppercase tracking-widest block mb-1.5">Nombres *</label>
                <input type="text" value={form.nombres} onChange={(e) => setField('nombres', e.target.value)}
                  placeholder="Tu nombre completo"
                  className="w-full text-sm border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-black transition-colors" />
              </div>

              {/* Celular */}
              <div>
                <label className="text-xs font-bold text-gray-600 uppercase tracking-widest block mb-1.5">Celular *</label>
                <input type="tel" value={form.celular} onChange={(e) => setField('celular', e.target.value)}
                  placeholder="3XX XXX XXXX"
                  className="w-full text-sm border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-black transition-colors" />
              </div>

              {/* Dirección */}
              <div>
                <label className="text-xs font-bold text-gray-600 uppercase tracking-widest block mb-1.5">Dirección *</label>
                <input type="text" value={form.direccion} onChange={(e) => setField('direccion', e.target.value)}
                  placeholder="Calle 10 # 5-23, Ciudad"
                  className="w-full text-sm border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-black transition-colors" />
                {/* GPS button */}
                <button onClick={detectarUbicacion} disabled={locLoading}
                  className={`mt-2 flex items-center gap-2 text-xs font-bold px-3 py-2 rounded-xl border transition-colors ${form.mapsLink ? 'border-green-400 bg-green-50 text-green-700' : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-black hover:text-black'}`}>
                  {locLoading ? <Loader2 size={13} className="animate-spin" /> : <MapPin size={13} />}
                  {form.mapsLink ? '📍 Ubicación guardada' : 'Usar mi ubicación actual'}
                </button>
                {form.mapsLink && (
                  <a href={form.mapsLink} target="_blank" rel="noreferrer"
                    className="block mt-1 text-xs text-blue-500 hover:underline truncate">
                    {form.mapsLink}
                  </a>
                )}
              </div>

              {/* Forma de pago */}
              <div>
                <label className="text-xs font-bold text-gray-600 uppercase tracking-widest block mb-2">
                  <CreditCard size={12} className="inline mr-1" />Forma de pago *
                </label>
                <div className="flex gap-2">
                  {FORMAS_PAGO.map((fp) => (
                    <button key={fp} onClick={() => setField('formaPago', fp)}
                      className={`flex-1 py-2.5 rounded-xl border-2 font-bold text-sm transition-colors ${form.formaPago === fp ? 'bg-black text-amarillo border-black' : 'border-gray-200 text-gray-600 hover:border-black bg-white'}`}>
                      {fp}
                    </button>
                  ))}
                </div>
                {(form.formaPago === 'Nequi' || form.formaPago === 'Transferencia') && (
                  <div className="mt-2 bg-amarillo/20 border border-amarillo rounded-xl px-3 py-2 text-xs font-semibold text-gray-700">
                    📲 Enviar pago a Nequi: <span className="font-bold text-black">3135707125</span>
                  </div>
                )}
              </div>

              {/* Resumen mini */}
              <div className="bg-gray-50 rounded-2xl p-3">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Resumen del pedido</p>
                {items.map((i) => (
                  <div key={i.key} className="flex justify-between text-sm py-0.5">
                    <span className="text-gray-600 truncate pr-2">{i.producto.nombre} {i.talla ? `(${i.talla})` : ''} ×{i.cantidad}</span>
                    <span className="font-bold text-black flex-shrink-0">{formatPrecio(i.producto.precio * i.cantidad)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-sm pt-2 mt-1 border-t border-gray-200">
                  <span className="font-bold text-black">Total</span>
                  <span className="font-bold text-black">{formatPrecio(total)}</span>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 px-5 py-5 bg-white flex-shrink-0">
              <button onClick={handleSubmit} disabled={!canSubmit || submitting}
                className={`w-full font-bold py-4 rounded-2xl flex items-center justify-center gap-2 text-sm transition-colors shadow-lg ${canSubmit && !submitting ? 'bg-green-500 hover:bg-green-600 text-white' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}>
                {submitting ? <Loader2 size={18} className="animate-spin" /> : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    Enviar pedido por WhatsApp
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
