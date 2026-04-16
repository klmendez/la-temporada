import { useState, useRef, useEffect, useMemo } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { storage, db } from '../firebase';
import { useTemporada } from '../context/TemporadaContext';
import { formatPrecio, productasColombia, productosMadre, productosJugueteria } from '../data/products';
import { Check, Lock, LogOut, Settings, Upload, Loader2, Plus, Trash2, Package, CalendarDays, X, Eye, EyeOff, ClipboardList, MapPin, CheckCircle2, XCircle, Send, AlertTriangle, Menu, Pencil, Download } from 'lucide-react';

const ADMIN_PIN = '1234';

const BADGE_COLORS = [
  { label: 'Amarillo', value: 'bg-amarillo text-black' },
  { label: 'Rojo', value: 'bg-rojo text-white' },
  { label: 'Negro', value: 'bg-black text-amarillo' },
  { label: 'Naranja', value: 'bg-orange-500 text-white' },
];
const HIGHLIGHT_COLORS = [
  { label: 'Amarillo', value: 'text-amarillo' },
  { label: 'Rojo', value: 'text-rojo' },
  { label: 'Naranja', value: 'text-orange-400' },
  { label: 'Morado', value: 'text-purple-400' },
];
const CTA_BG = [
  { label: 'Amarillo', value: 'bg-amarillo hover:bg-amarillo-dark text-black' },
  { label: 'Rojo', value: 'bg-rojo hover:bg-rojo-dark text-white' },
  { label: 'Naranja', value: 'bg-orange-500 hover:bg-orange-600 text-white' },
];
const OVERLAYS = [
  { label: 'Amarillo', value: 'from-yellow-900/80 via-yellow-800/50 to-transparent' },
  { label: 'Rosa', value: 'from-pink-900/80 via-pink-800/50 to-transparent' },
  { label: 'Morado', value: 'from-purple-900/80 via-purple-800/50 to-transparent' },
  { label: 'Rojo', value: 'from-red-900/80 via-red-800/50 to-transparent' },
  { label: 'Naranja', value: 'from-orange-900/80 via-orange-800/50 to-transparent' },
  { label: 'Negro', value: 'from-black/80 via-black/50 to-transparent' },
];
const RUTAS = ['/tienda', '/colombia', '/dia-de-la-madre', '/jugueteria', '/nosotros', '/contacto'];

const EMPTY_T = {
  nombre: '', announcement: '',
  badgeText: '', badgeColor: 'bg-amarillo text-black',
  heroTitle: '', heroTitleHighlight: '', heroHighlightColor: 'text-amarillo',
  heroOverlay: 'from-black/80 via-black/50 to-transparent',
  heroSubtitle: '', ctaText: 'Ver Colección', ctaLink: '/tienda',
  ctaWa: '', ctaBg: 'bg-amarillo hover:bg-amarillo-dark text-black', heroBg: '',
};

const EMPTY_P = { nombre: '', precio: '', descripcion: '', categorias: ['general'], imagen: '', variantes: [] };
const EMPTY_VAR = { nombre: '', opciones: '' };

function getProdCategorias(p) {
  if (Array.isArray(p.categorias) && p.categorias.length) return p.categorias;
  if (p.categoria) return [p.categoria];
  return ['general'];
}

const Field = ({ label, children }) => (
  <div className="flex flex-col gap-1">
    <label className="text-xs font-bold text-gray-600 uppercase tracking-wide">{label}</label>
    {children}
  </div>
);

export default function Admin() {
  const {
    temporadaActiva, activeId, cambiarTemporada, actualizarImagenTemporada,
    crearTemporada, eliminarTemporadaCustom, toggleHabilitada, agregarProducto, eliminarProducto, actualizarProducto,
    temporadas, customTemporadas, productos, imageOverrides, habilitadaMap,
  } = useTemporada();

  const [autenticado, setAutenticado] = useState(() => sessionStorage.getItem('admin_auth') === 'true');
  const [pin, setPin] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState('temporadas');

  const [uploadingFor, setUploadingFor] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);
  const [pendingUploadId, setPendingUploadId] = useState(null);

  const [nuevaForm, setNuevaForm] = useState(EMPTY_T);
  const [heroUploading, setHeroUploading] = useState(false);
  const [heroProgress, setHeroProgress] = useState(0);
  const [savingT, setSavingT] = useState(false);
  const heroFileRef = useRef(null);

  const [prodForm, setProdForm] = useState(EMPTY_P);
  const [prodFiltro, setProdFiltro] = useState('todos');
  const [editingProdId, setEditingProdId] = useState(null);
  const [newVariante, setNewVariante] = useState(EMPTY_VAR);
  const [prodSaveError, setProdSaveError] = useState('');
  const [prodImgUploading, setProdImgUploading] = useState(false);
  const [prodImgProgress, setProdImgProgress] = useState(0);
  const [savingP, setSavingP] = useState(false);
  const prodFileRef = useRef(null);

  const [pedidos, setPedidos] = useState([]);
  const [pedidosFiltro, setPedidosFiltro] = useState('todos');
  const [selectedPedido, setSelectedPedido] = useState(null);
  const [editMsg, setEditMsg] = useState('');
  const [editingPedidoData, setEditingPedidoData] = useState(null);
  const [savingPedido, setSavingPedido] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [modalSearch, setModalSearch] = useState('');
  const [selectedModalProd, setSelectedModalProd] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [modalQty, setModalQty] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'pedidos'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setPedidos(snap.docs.map((d) => ({ firestoreId: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  async function toggleEstadoPedido(firestoreId, estadoActual, clienteNombre, clienteCelular, numeroOrden) {
    const nuevo = estadoActual === 'pagado' ? 'no_pagado' : 'pagado';
    await updateDoc(doc(db, 'pedidos', firestoreId), { estado: nuevo });
    if (clienteCelular) {
      const txt = nuevo === 'pagado'
        ? `✅ Hola ${clienteNombre}, confirmamos que tu pedido *${numeroOrden}* ha sido marcado como *PAGADO*. ¡Gracias! 🎉`
        : `⚠️ Hola ${clienteNombre}, el estado de tu pedido *${numeroOrden}* ha cambiado a *PENDIENTE DE PAGO*. Escríbenos si tienes dudas.`;
      window.open(waCliente(clienteCelular, txt), '_blank');
    }
  }

  function waCliente(celular, mensaje) {
    const num = String(celular || '').replace(/\D/g, '');
    const full = num.startsWith('57') ? num : `57${num}`;
    return `https://api.whatsapp.com/send?phone=${full}&text=${encodeURIComponent(mensaje)}`;
  }

  async function handleDeletePedido(pedido) {
    if (!window.confirm(`¿Eliminar el pedido ${pedido.numeroOrden}? Esta acción no se puede deshacer.`)) return;
    const txt = `Hola ${pedido.cliente?.nombres}, lamentamos informarte que tu pedido *${pedido.numeroOrden}* en La Temporada ha sido cancelado. Si tienes preguntas contáctanos.`;
    window.open(waCliente(pedido.cliente?.celular, txt), '_blank');
    await deleteDoc(doc(db, 'pedidos', pedido.firestoreId));
    setSelectedPedido(null);
  }

  async function handleGuardarPedido() {
    if (!editingPedidoData) return;
    setSavingPedido(true);
    const newTotal = (editingPedidoData.items || []).reduce((s, it) => s + (it.precio || 0) * (it.cantidad || 1), 0);
    await updateDoc(doc(db, 'pedidos', editingPedidoData.firestoreId), {
      cliente: {
        nombres: editingPedidoData.nombres,
        celular: editingPedidoData.celular,
        direccion: editingPedidoData.direccion,
        mapsLink: editingPedidoData.mapsLink,
      },
      formaPago: editingPedidoData.formaPago,
      nota: editingPedidoData.nota,
      items: editingPedidoData.items,
      total: newTotal,
    });
    setSavingPedido(false);
    setEditingPedidoData(null);
    setShowAddProductModal(false);
    setModalSearch('');
    setSelectedModalProd(null);
    setSelectedVariant('');
    setModalQty(1);
  }

  function downloadExcelPedidos() {
    const headers = ['Orden', 'Nombre', 'Celular', 'Direccion', 'Link Maps', 'Forma de Pago', 'Productos', 'Total', 'Estado', 'Fecha'];
    const rows = pedidos.map((p) => [
      p.numeroOrden || '',
      p.cliente?.nombres || '',
      p.cliente?.celular || '',
      p.cliente?.direccion || '',
      p.cliente?.mapsLink || '',
      p.formaPago || '',
      (p.items || []).map((i) => `${i.nombre} x${i.cantidad}${i.talla ? ` (${i.talla})` : ''}`).join(' | '),
      p.total || 0,
      p.estado === 'pagado' ? 'Pagado' : 'Sin pagar',
      p.createdAt?.toDate ? p.createdAt.toDate().toLocaleString('es-CO') : '',
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pedidos-la-temporada-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSelectFile(temporadaId) {
    setPendingUploadId(temporadaId);
    fileInputRef.current.click();
  }

  async function handleFileChange(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || !pendingUploadId) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setUploadError('Solo se permiten imágenes JPG, PNG o WEBP.');
      return;
    }

    setUploadingFor(pendingUploadId);
    setUploadProgress(0);
    setUploadError('');

    const storageRef = ref(storage, `heroes/${pendingUploadId}-${Date.now()}`);
    const task = uploadBytesResumable(storageRef, file);

    task.on('state_changed',
      (snap) => {
        setUploadProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
      },
      (err) => {
        setUploadError('Error subiendo imagen: ' + err.message);
        setUploadingFor(null);
      },
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        await actualizarImagenTemporada(pendingUploadId, url);
        setUploadingFor(null);
        setPendingUploadId(null);
      }
    );
  }

  function uploadFile(storageRef, file, onProgress, onSuccess, onError) {
    const task = uploadBytesResumable(storageRef, file);
    task.on('state_changed',
      (s) => onProgress(Math.round((s.bytesTransferred / s.totalBytes) * 100)),
      onError,
      async () => { const url = await getDownloadURL(task.snapshot.ref); onSuccess(url); }
    );
  }

  async function handleHeroUpload(e) {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    setHeroUploading(true); setHeroProgress(0);
    uploadFile(
      ref(storage, `heroes/nueva-${Date.now()}`), file,
      setHeroProgress,
      (url) => { setNuevaForm((f) => ({ ...f, heroBg: url })); setHeroUploading(false); },
      () => setHeroUploading(false)
    );
  }

  async function handleNuevaTemporada(e) {
    e.preventDefault();
    if (!nuevaForm.nombre.trim()) return;
    setSavingT(true);
    await crearTemporada(nuevaForm);
    setNuevaForm(EMPTY_T);
    setSavingT(false);
    setTab('temporadas');
  }

  async function handleProdImageUpload(e) {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    setProdImgUploading(true); setProdImgProgress(0);
    uploadFile(
      ref(storage, `productos/${Date.now()}`), file,
      setProdImgProgress,
      (url) => { setProdForm((f) => ({ ...f, imagen: url })); setProdImgUploading(false); },
      () => setProdImgUploading(false)
    );
  }

  async function handleAgregarProducto(e) {
    e.preventDefault();
    if (!prodForm.nombre.trim()) return;
    setProdSaveError('');

    const categorias = (prodForm.categorias || []).filter(Boolean);
    if (categorias.length === 0) {
      setProdSaveError('Selecciona al menos una temporada.');
      return;
    }

    const precioNum = prodForm.precio === '' || prodForm.precio === null || prodForm.precio === undefined
      ? 0
      : Number(prodForm.precio);
    if (Number.isNaN(precioNum)) {
      setProdSaveError('El precio no es válido.');
      return;
    }

    const variantesLimpias = (prodForm.variantes || [])
      .filter((v) => v && typeof v.nombre === 'string' && v.nombre.trim())
      .map((v) => ({
        nombre: v.nombre.trim(),
        opciones: Array.isArray(v.opciones)
          ? v.opciones.map((o) => String(o).trim()).filter(Boolean)
          : [],
      }))
      .filter((v) => v.opciones.length > 0);

    const data = {
      nombre: prodForm.nombre.trim(),
      descripcion: (prodForm.descripcion || '').trim(),
      imagen: (prodForm.imagen || '').trim(),
      categorias,
      precio: precioNum,
      variantes: variantesLimpias,
    };

    setSavingP(true);
    try {
      if (editingProdId) {
        await actualizarProducto(editingProdId, data);
        setEditingProdId(null);
      } else {
        await agregarProducto(data);
      }
      setProdForm(EMPTY_P);
      setNewVariante(EMPTY_VAR);
    } catch (err) {
      console.error('Error guardando producto:', err);
      setProdSaveError(err?.message || 'No se pudo guardar el producto.');
    } finally {
      setSavingP(false);
    }
  }

  function handleEditarProducto(p) {
    setProdForm({
      nombre: p.nombre || '',
      precio: p.precio || '',
      descripcion: p.descripcion || '',
      categorias: getProdCategorias(p),
      imagen: p.imagen || '',
      variantes: p.variantes || (p.tallas ? [{ nombre: 'Talla', opciones: p.tallas }] : []),
    });
    setEditingProdId(p.id);
    setNewVariante(EMPTY_VAR);
  }

  function handleAddVariante() {
    if (!newVariante.nombre.trim() || !newVariante.opciones.trim()) return;
    const opciones = newVariante.opciones.split(',').map((o) => o.trim()).filter(Boolean);
    setProdForm((f) => ({ ...f, variantes: [...(f.variantes || []), { nombre: newVariante.nombre.trim(), opciones }] }));
    setNewVariante(EMPTY_VAR);
  }

  function handleLogin(e) {
    e.preventDefault();
    if (pin === ADMIN_PIN) {
      sessionStorage.setItem('admin_auth', 'true');
      setAutenticado(true);
      setLoginError('');
    } else {
      setLoginError('PIN incorrecto. Inténtalo de nuevo.');
      setPin('');
    }
  }

  function handleLogout() {
    sessionStorage.removeItem('admin_auth');
    setAutenticado(false);
    setPin('');
  }

  if (!autenticado) {
    return (
      <main className="flex-1 flex items-center justify-center bg-crema px-4 py-20">
        <div className="bg-white rounded-3xl shadow-xl p-8 w-full max-w-sm">
          <div className="flex flex-col items-center gap-3 mb-8">
            <div className="bg-black rounded-2xl p-3">
              <Lock size={28} className="text-amarillo" />
            </div>
            <h1 className="text-2xl font-bold text-black">Panel de Administrador</h1>
            <p className="text-gray-500 text-sm text-center">Ingresa tu PIN para gestionar la temporada activa</p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">PIN de acceso</label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                maxLength={8}
                className="w-full border-2 border-gray-200 focus:border-black rounded-xl px-4 py-3 text-center text-2xl tracking-widest font-bold outline-none transition-colors"
                autoFocus
              />
            </div>
            {loginError && <p className="text-rojo text-sm font-semibold text-center">{loginError}</p>}
            <button
              type="submit"
              className="bg-black text-amarillo font-bold py-3 rounded-xl hover:bg-gray-900 transition-colors"
            >
              Entrar
            </button>
          </form>
          <p className="text-xs text-gray-400 text-center mt-6">Esta página no es visible para los clientes</p>
        </div>
      </main>
    );
  }

  const staticProductos = useMemo(() => [
    ...productasColombia.map((p) => ({ ...p, id: String(p.id), _static: true })),
    ...productosMadre.map((p) => ({ ...p, id: String(p.id), _static: true })),
    ...productosJugueteria.map((p) => ({ ...p, id: String(p.id), _static: true })),
  ], []);

  const allProductos = useMemo(() => [
    ...productos,
    ...staticProductos.filter((sp) => !productos.some((fp) => String(fp.id) === sp.id)),
  ], [productos, staticProductos]);

  const prodsFiltrados = useMemo(() => (
    prodFiltro === 'todos'
      ? allProductos
      : allProductos.filter((p) => getProdCategorias(p).includes(prodFiltro))
  ), [prodFiltro, allProductos]);

  const inp = 'border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-black transition-colors w-full';
  const sel = inp + ' bg-white';

  const NAV_ITEMS = [
    { id: 'temporadas', icon: <CalendarDays size={17} />, label: 'Temporadas', badge: null },
    { id: 'nueva',      icon: <Plus size={17} />,         label: 'Nueva Temporada', badge: null },
    { id: 'productos',  icon: <Package size={17} />,      label: 'Productos', badge: null },
    { id: 'pedidos',    icon: <ClipboardList size={17} />, label: 'Pedidos',
      badge: pedidos.filter((p) => p.estado === 'no_pagado').length || null },
  ];

  return (
    <div className="flex-1 flex min-h-screen">

      {/* Backdrop mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={`fixed md:sticky top-0 left-0 h-screen z-50 md:z-auto w-64 md:w-56 bg-black flex flex-col flex-shrink-0 transition-transform duration-300 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}>

        {/* Brand */}
        <div className="px-4 py-5 border-b border-white/10">
          <div className="flex items-center gap-2.5 mb-3">
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden ml-auto p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X size={16} />
            </button>
            <div className="bg-amarillo rounded-xl p-1.5 flex-shrink-0">
              <Settings size={15} className="text-black" />
            </div>
            <div className="min-w-0">
              <p className="text-white font-bold text-sm leading-none truncate">La Temporada</p>
              <p className="text-white/40 text-[10px] mt-0.5">Panel Admin</p>
            </div>
          </div>
          <div className="bg-white/5 rounded-xl px-3 py-2">
            <p className="text-white/40 text-[10px] uppercase tracking-widest">Temporada activa</p>
            <p className="text-amarillo font-bold text-xs mt-0.5 truncate">{temporadaActiva.nombre}</p>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-2 py-4 flex flex-col gap-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ id, icon, label, badge }) => (
            <button
              key={id}
              onClick={() => { setTab(id); setSidebarOpen(false); }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all w-full text-left ${
                tab === id ? 'bg-amarillo text-black' : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <span className="flex-shrink-0">{icon}</span>
              <span className="flex-1 truncate">{label}</span>
              {badge ? (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0 ${
                  tab === id ? 'bg-black text-amarillo' : 'bg-red-500 text-white'
                }`}>{badge}</span>
              ) : null}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-2 pb-4 border-t border-white/10 pt-3">
          <button onClick={handleLogout}
            className="flex items-center gap-2.5 text-sm font-bold text-white/50 hover:text-white w-full px-3 py-2.5 rounded-xl hover:bg-white/10 transition-colors">
            <LogOut size={15} /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ── Content ── */}
      <main className="flex-1 bg-crema overflow-y-auto">

        {/* Mobile top bar */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200 sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-xl bg-black text-amarillo"
          >
            <Menu size={18} />
          </button>
          <p className="font-bold text-black text-sm">
            {{ temporadas: 'Temporadas', nueva: 'Nueva Temporada', productos: 'Productos', pedidos: 'Pedidos' }[tab]}
          </p>
        </div>

        <div className="max-w-4xl mx-auto px-4 md:px-6 py-6 md:py-8">

          {/* Page title (desktop only) */}
          <h2 className="hidden md:block text-2xl font-bold text-black mb-7">
            {{ temporadas: 'Temporadas', nueva: 'Nueva Temporada', productos: 'Productos', pedidos: 'Pedidos' }[tab]}
          </h2>

        {/* Hidden file inputs */}
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
        <input ref={heroFileRef} type="file" accept="image/*" className="hidden" onChange={handleHeroUpload} />
        <input ref={prodFileRef} type="file" accept="image/*" className="hidden" onChange={handleProdImageUpload} />

        {/* ── TAB: TEMPORADAS ── */}
        {tab === 'temporadas' && (
          <div>
            {uploadError && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm font-semibold px-4 py-3 rounded-xl">{uploadError}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {temporadas.map((t) => {
                const isActive = t.id === activeId;
                const isUploading = uploadingFor === t.id;
                const hasOverride = imageOverrides[t.id]?.heroBg;
                const isCustom = customTemporadas.some((c) => c.id === t.id);
                return (
                  <div key={t.id} className={`rounded-xl border-2 p-3 bg-white transition-all ${isActive ? 'border-black shadow-md' : 'border-gray-200'} ${!habilitadaMap[t.id] ? 'opacity-60' : ''}`}>
                    <div className="relative rounded-lg overflow-hidden h-20 mb-3 bg-gray-100">
                      <img src={hasOverride || t.heroBg} alt={t.nombre} className="w-full h-full object-cover" />
                      {isCustom && <span className="absolute top-1 left-1 bg-purple-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">Custom</span>}
                      {!habilitadaMap[t.id] && <span className="absolute top-1 right-1 bg-gray-700 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">Pronto</span>}
                      {habilitadaMap[t.id] && hasOverride && <span className="absolute top-1 right-1 bg-green-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">Img custom</span>}
                    </div>
                    <div className="flex items-start justify-between gap-1 mb-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-black text-xs">{t.nombre}</p>
                        <p className="text-gray-400 text-[10px] mt-0.5 line-clamp-1">{t.announcement}</p>
                      </div>
                      {isActive && <span className="flex-shrink-0 bg-black text-amarillo text-[9px] font-bold px-2 py-0.5 rounded-full">Activa</span>}
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => cambiarTemporada(t.id)} disabled={isActive}
                        className={`flex-1 text-[10px] font-bold py-1.5 rounded-lg transition-colors ${isActive ? 'bg-black text-amarillo cursor-default' : 'bg-gray-100 hover:bg-gray-200 text-gray-700'}`}>
                        {isActive ? 'Activa' : 'Activar'}
                      </button>
                      <button
                        onClick={() => toggleHabilitada(t.id, !habilitadaMap[t.id])}
                        title={habilitadaMap[t.id] ? 'Ocultar (Próximamente)' : 'Publicar'}
                        className={`flex items-center gap-1 text-[10px] font-bold py-1.5 px-2 rounded-lg transition-colors ${
                          habilitadaMap[t.id] ? 'bg-gray-100 hover:bg-gray-200 text-gray-700' : 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                        }`}>
                        {habilitadaMap[t.id] ? <Eye size={10} /> : <EyeOff size={10} />}
                      </button>
                      <button onClick={() => { setPendingUploadId(t.id); fileInputRef.current.click(); }} disabled={!!uploadingFor}
                        className="flex items-center gap-1 text-[10px] font-bold py-1.5 px-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50">
                        {isUploading ? <><Loader2 size={10} className="animate-spin" />{uploadProgress}%</> : <><Upload size={10} />Img</>}
                      </button>
                      {isCustom && (
                        <button onClick={() => { if (window.confirm('¿Eliminar esta temporada?')) eliminarTemporadaCustom(t.id); }}
                          className="text-[10px] font-bold py-1.5 px-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors">
                          <Trash2 size={10} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-gray-400 text-center mt-6">Los cambios se aplican de inmediato para todos los visitantes</p>
          </div>
        )}

        {/* ── TAB: NUEVA TEMPORADA ── */}
        {tab === 'nueva' && (
          <form onSubmit={handleNuevaTemporada} className="bg-white rounded-xl border border-gray-200 p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nombre de la temporada *">
              <input className={inp} value={nuevaForm.nombre} onChange={(e) => setNuevaForm((f) => ({ ...f, nombre: e.target.value }))} placeholder="Ej: Día del Padre" required />
            </Field>
            <Field label="Texto del anuncio (barra superior)">
              <input className={inp} value={nuevaForm.announcement} onChange={(e) => setNuevaForm((f) => ({ ...f, announcement: e.target.value }))} placeholder="Envíos rápidos — Detalles únicos" />
            </Field>
            <Field label="Badge texto">
              <input className={inp} value={nuevaForm.badgeText} onChange={(e) => setNuevaForm((f) => ({ ...f, badgeText: e.target.value }))} placeholder="Ej: Especial" />
            </Field>
            <Field label="Badge color">
              <select className={sel} value={nuevaForm.badgeColor} onChange={(e) => setNuevaForm((f) => ({ ...f, badgeColor: e.target.value }))}>
                {BADGE_COLORS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Título hero (completo)">
              <input className={inp} value={nuevaForm.heroTitle} onChange={(e) => setNuevaForm((f) => ({ ...f, heroTitle: e.target.value }))} placeholder="Ej: Celebra a papá con amor" />
            </Field>
            <Field label="Palabra destacada del título">
              <input className={inp} value={nuevaForm.heroTitleHighlight} onChange={(e) => setNuevaForm((f) => ({ ...f, heroTitleHighlight: e.target.value }))} placeholder="Ej: amor" />
            </Field>
            <Field label="Color del texto destacado">
              <select className={sel} value={nuevaForm.heroHighlightColor} onChange={(e) => setNuevaForm((f) => ({ ...f, heroHighlightColor: e.target.value }))}>
                {HIGHLIGHT_COLORS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Color gradiente hero">
              <select className={sel} value={nuevaForm.heroOverlay} onChange={(e) => setNuevaForm((f) => ({ ...f, heroOverlay: e.target.value }))}>
                {OVERLAYS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Subtítulo hero">
              <input className={inp} value={nuevaForm.heroSubtitle} onChange={(e) => setNuevaForm((f) => ({ ...f, heroSubtitle: e.target.value }))} placeholder="Descripción breve de la temporada" />
            </Field>
            <Field label="Texto botón CTA">
              <input className={inp} value={nuevaForm.ctaText} onChange={(e) => setNuevaForm((f) => ({ ...f, ctaText: e.target.value }))} placeholder="Ver Colección" />
            </Field>
            <Field label="Enlace del CTA">
              <select className={sel} value={nuevaForm.ctaLink} onChange={(e) => setNuevaForm((f) => ({ ...f, ctaLink: e.target.value }))}>
                {RUTAS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Mensaje WhatsApp">
              <input className={inp} value={nuevaForm.ctaWa} onChange={(e) => setNuevaForm((f) => ({ ...f, ctaWa: e.target.value }))} placeholder="Hola, quiero ver esta colección" />
            </Field>
            <Field label="Color botón CTA">
              <select className={sel} value={nuevaForm.ctaBg} onChange={(e) => setNuevaForm((f) => ({ ...f, ctaBg: e.target.value }))}>
                {CTA_BG.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <Field label="Imagen hero">
              <div className="flex gap-2 items-center">
                <button type="button" onClick={() => heroFileRef.current.click()} disabled={heroUploading}
                  className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50">
                  {heroUploading ? <><Loader2 size={12} className="animate-spin" />{heroProgress}%</> : <><Upload size={12} />Subir</>}
                </button>
                {nuevaForm.heroBg && <img src={nuevaForm.heroBg} className="h-10 w-10 object-cover rounded-md border border-gray-200" alt="preview" />}
              </div>
              <input className={inp} value={nuevaForm.heroBg} onChange={(e) => setNuevaForm((f) => ({ ...f, heroBg: e.target.value }))} placeholder="O pega URL de imagen" />
            </Field>

            <div className="sm:col-span-2 flex gap-3 pt-2">
              <button type="submit" disabled={savingT || !nuevaForm.nombre.trim()}
                className="flex items-center gap-2 bg-black text-amarillo font-bold px-6 py-2.5 rounded-xl hover:bg-gray-900 transition-colors disabled:opacity-50">
                {savingT ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                {savingT ? 'Guardando...' : 'Crear temporada'}
              </button>
              <button type="button" onClick={() => setNuevaForm(EMPTY_T)} className="text-xs font-bold text-gray-500 hover:text-black px-4 py-2 rounded-xl border border-gray-200 hover:border-black transition-colors">
                Limpiar
              </button>
            </div>
          </form>
        )}

        {/* ── TAB: PEDIDOS ── */}
        {tab === 'pedidos' && (
          <div>
            {/* ── DETAIL VIEW ── */}
            {selectedPedido ? (() => {
              const p = pedidos.find((x) => x.firestoreId === selectedPedido) || {};
              return (
                <div>
                  <button onClick={() => { setSelectedPedido(null); setEditMsg(''); }}
                    className="flex items-center gap-2 text-sm font-bold text-gray-600 hover:text-black mb-5 border border-gray-200 hover:border-black px-3 py-1.5 rounded-full transition-colors">
                    ← Volver a la lista
                  </button>

                  <div className={`bg-white rounded-2xl border-2 p-5 ${
                    p.estado === 'pagado' ? 'border-green-200' : 'border-gray-200'
                  }`}>
                    {/* Header detalle */}
                    <div className="flex items-start justify-between gap-3 mb-5">
                      <div>
                        <p className="font-bold text-black text-xl tracking-widest">{p.numeroOrden}</p>
                        <p className="text-gray-400 text-xs mt-1">
                          {p.createdAt?.toDate ? p.createdAt.toDate().toLocaleString('es-CO') : 'Recién creado'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setShowAddProductModal(false);
                            setModalSearch('');
                            setSelectedModalProd(null);
                            setSelectedVariant('');
                            setModalQty(1);
                            setEditingPedidoData({
                              firestoreId: p.firestoreId,
                              nombres: p.cliente?.nombres || '',
                              celular: p.cliente?.celular || '',
                              direccion: p.cliente?.direccion || '',
                              mapsLink: p.cliente?.mapsLink || '',
                              formaPago: p.formaPago || '',
                              nota: p.nota || '',
                              items: (p.items || []).map((it) => ({ ...it })),
                            });
                          }}
                          className="flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-full border-2 border-gray-200 hover:border-black bg-white text-gray-600 hover:text-black transition-all">
                          <Pencil size={14} /> Editar
                        </button>
                        <button
                          onClick={() => toggleEstadoPedido(p.firestoreId, p.estado, p.cliente?.nombres, p.cliente?.celular, p.numeroOrden)}
                          className={`flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-full border-2 transition-all ${
                            p.estado === 'pagado'
                              ? 'bg-green-50 border-green-400 text-green-700 hover:bg-green-100'
                              : 'bg-red-50 border-red-300 text-red-600 hover:bg-red-100'
                          }`}
                        >
                          {p.estado === 'pagado'
                            ? <><CheckCircle2 size={15} /> Pagado</>
                            : <><XCircle size={15} /> No pagado</>}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Cliente */}
                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Datos del cliente</p>
                        {editingPedidoData?.firestoreId === p.firestoreId ? (
                          <div className="flex flex-col gap-2">
                            <input value={editingPedidoData.nombres} onChange={(e) => setEditingPedidoData((d) => ({ ...d, nombres: e.target.value }))} placeholder="Nombre completo" className={inp} />
                            <input value={editingPedidoData.celular} onChange={(e) => setEditingPedidoData((d) => ({ ...d, celular: e.target.value }))} placeholder="Celular" className={inp} />
                            <input value={editingPedidoData.direccion} onChange={(e) => setEditingPedidoData((d) => ({ ...d, direccion: e.target.value }))} placeholder="Dirección" className={inp} />
                            <input value={editingPedidoData.mapsLink} onChange={(e) => setEditingPedidoData((d) => ({ ...d, mapsLink: e.target.value }))} placeholder="Link Google Maps" className={inp} />
                            <input value={editingPedidoData.formaPago} onChange={(e) => setEditingPedidoData((d) => ({ ...d, formaPago: e.target.value }))} placeholder="Forma de pago" className={inp} />
                            <textarea value={editingPedidoData.nota} onChange={(e) => setEditingPedidoData((d) => ({ ...d, nota: e.target.value }))} placeholder="Nota interna (solo visible en admin)…" rows={2} className={inp + ' resize-none'} />
                            <div className="flex gap-2 mt-1">
                              <button onClick={handleGuardarPedido} disabled={savingPedido}
                                className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl bg-black text-amarillo hover:bg-gray-900 transition-colors disabled:opacity-50">
                                {savingPedido ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} Guardar
                              </button>
                              <button onClick={() => setEditingPedidoData(null)}
                                className="text-xs font-bold px-4 py-2 rounded-xl border border-gray-200 hover:border-black text-gray-500 hover:text-black transition-colors">
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="font-bold text-black text-base">{p.cliente?.nombres}</p>
                            <p className="text-gray-600 text-sm mt-1">📱 {p.cliente?.celular}</p>
                            <p className="text-gray-600 text-sm mt-1">📍 {p.cliente?.direccion}</p>
                            {p.cliente?.mapsLink && (
                              <a href={p.cliente.mapsLink} target="_blank" rel="noreferrer"
                                className="mt-2 flex items-center gap-1.5 text-sm text-blue-500 hover:underline font-semibold">
                                <MapPin size={13} /> Ver ubicación en Maps
                              </a>
                            )}
                            <p className="text-gray-500 text-sm mt-2">💳 Forma de pago: <span className="font-bold text-black">{p.formaPago}</span></p>
                            {p.nota && <p className="text-gray-500 text-sm mt-2">📝 Nota: <span className="font-bold text-black">{p.nota}</span></p>}
                          </>
                        )}
                      </div>

                      {/* Productos */}
                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Productos</p>
                        {editingPedidoData?.firestoreId === p.firestoreId ? (
                          <div className="flex flex-col gap-2">
                            {editingPedidoData.items.map((item, i) => (
                              <div key={i} className="flex items-center gap-2">
                                {item.imagen && <img src={item.imagen} alt={item.nombre} className="w-8 h-8 object-contain rounded-lg border border-gray-200 bg-white flex-shrink-0" />}
                                <span className="text-xs font-bold flex-1 truncate">{item.nombre}{item.talla ? ` (${item.talla})` : ''}</span>
                                <input
                                  type="number" min="1" value={item.cantidad}
                                  onChange={(e) => setEditingPedidoData((d) => ({
                                    ...d,
                                    items: d.items.map((it, idx) => idx === i ? { ...it, cantidad: Math.max(1, Number(e.target.value)) } : it),
                                  }))}
                                  className="w-12 border border-gray-200 rounded-lg px-1 py-1 text-xs text-center outline-none focus:border-black"
                                />
                                <span className="text-xs font-bold text-black w-16 text-right flex-shrink-0">{formatPrecio((item.precio || 0) * item.cantidad)}</span>
                                <button
                                  onClick={() => setEditingPedidoData((d) => ({ ...d, items: d.items.filter((_, idx) => idx !== i) }))}
                                  className="text-red-400 hover:text-red-600 transition-colors flex-shrink-0"
                                ><X size={14} /></button>
                              </div>
                            ))}
                            {/* Agregar producto */}
                            <div className="flex gap-2 items-center mt-2 pt-2 border-t border-gray-200">
                              <button
                                onClick={() => setShowAddProductModal(true)}
                                className="flex-1 flex items-center justify-center gap-2 border border-gray-200 rounded-lg px-3 py-2 text-xs font-bold text-gray-600 hover:text-black hover:border-black transition-colors bg-white"
                              >
                                <Plus size={14} /> Agregar producto
                              </button>
                            </div>
                            <div className="flex justify-between mt-1 pt-2 border-t border-gray-200">
                              <span className="text-xs font-bold text-gray-500">Nuevo total</span>
                              <span className="text-sm font-bold text-black">{formatPrecio(editingPedidoData.items.reduce((s, it) => s + (it.precio || 0) * (it.cantidad || 1), 0))}</span>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-col gap-2">
                              {(p.items || []).map((item, i) => (
                                <div key={i} className="flex items-center gap-3">
                                  {item.imagen && (
                                    <img src={item.imagen} alt={item.nombre}
                                      className="w-10 h-10 object-contain bg-white rounded-lg border border-gray-200 flex-shrink-0" />
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-black truncate">{item.nombre}</p>
                                    <p className="text-xs text-gray-500">
                                      {item.talla ? `Talla ${item.talla} · ` : ''}x{item.cantidad}
                                      {item.nota ? ` · "${item.nota}"` : ''}
                                    </p>
                                  </div>
                                  <p className="text-sm font-bold text-black flex-shrink-0">{formatPrecio(item.precio * item.cantidad)}</p>
                                </div>
                              ))}
                            </div>
                            <div className="flex justify-between mt-3 pt-3 border-t border-gray-200">
                              <span className="font-bold text-gray-500">Total</span>
                              <span className="text-base font-bold text-black">{formatPrecio(p.total)}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* ── Notificar al cliente ── */}
                    <div className="mt-5 pt-5 border-t border-gray-100">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Enviar mensaje al cliente</p>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {[
                          `✅ Tu pedido ${p.numeroOrden} está confirmado y listo. ¡Gracias por tu compra en La Temporada! 🎉`,
                          `🚚 Tu pedido ${p.numeroOrden} está en camino. Pronto lo recibirás.`,
                          `💳 Recordatorio: tu pedido ${p.numeroOrden} tiene pago pendiente. Envía el comprobante a este número.`,
                          `📦 Tu pedido ${p.numeroOrden} ya está listo para recoger.`,
                          `🛍️ Hola ${p.cliente?.nombres}, los productos de tu pedido *${p.numeroOrden}* han sido actualizados. Escríbenos si tienes alguna pregunta.`,
                        ].map((preset) => (
                          <button key={preset} onClick={() => setEditMsg(preset)}
                            className="text-xs font-semibold px-3 py-1.5 rounded-full border border-gray-200 hover:border-black bg-gray-50 hover:bg-white transition-colors text-left">
                            {preset.slice(0, 40)}…
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={editMsg}
                        onChange={(e) => setEditMsg(e.target.value)}
                        rows={3}
                        placeholder="Escribe un mensaje personalizado para el cliente…"
                        className="w-full text-sm border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-black transition-colors resize-none"
                      />
                      <a
                        href={editMsg.trim() ? waCliente(p.cliente?.celular, editMsg.trim()) : '#'}
                        target="_blank" rel="noreferrer"
                        onClick={(e) => { if (!editMsg.trim()) e.preventDefault(); }}
                        className={`mt-2 w-full flex items-center justify-center gap-2 text-sm font-bold py-3 rounded-xl transition-colors ${
                          editMsg.trim()
                            ? 'bg-green-500 hover:bg-green-600 text-white cursor-pointer'
                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        <Send size={15} /> Enviar por WhatsApp al cliente
                      </a>
                    </div>

                    {/* ── Eliminar pedido ── */}
                    <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
                      <button
                        onClick={() => handleDeletePedido(p)}
                        className="flex items-center gap-2 text-sm font-bold text-red-600 hover:text-white hover:bg-red-500 border-2 border-red-200 hover:border-red-500 px-4 py-2 rounded-xl transition-all">
                        <AlertTriangle size={15} /> Eliminar pedido
                      </button>
                    </div>
                  </div>
                </div>
              );
            })() : (
              /* ── LIST VIEW ── */
              <div>
                {/* Filtros + Exportar */}
                <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                  <div className="flex gap-2 flex-wrap">
                    {['todos','no_pagado','pagado'].map((f) => (
                      <button key={f} onClick={() => setPedidosFiltro(f)}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors ${
                          pedidosFiltro === f ? 'bg-black text-amarillo' : 'bg-white text-gray-600 border border-gray-200 hover:border-black'
                        }`}>
                        {f === 'todos' ? 'Todos' : f === 'no_pagado' ? '❌ Sin pagar' : '✅ Pagados'}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={downloadExcelPedidos}
                    disabled={pedidos.length === 0}
                    className="flex items-center gap-1.5 text-xs font-bold px-4 py-1.5 rounded-full bg-green-600 hover:bg-green-700 text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                    <Download size={13} /> Exportar Excel
                  </button>
                </div>

                {pedidos.length === 0 ? (
                  <div className="text-center py-16 text-gray-400">
                    <ClipboardList size={44} strokeWidth={1.2} className="mx-auto mb-3 text-gray-300" />
                    <p className="font-bold">No hay pedidos aún</p>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                      {/* Table header */}
                      <div className="grid min-w-[700px] gap-2 px-4 py-2.5 bg-gray-50 border-b border-gray-200 text-[10px] font-bold text-gray-500 uppercase tracking-widest"
                        style={{ gridTemplateColumns: '1fr 1.4fr 1fr 1.4fr 0.8fr 0.8fr 0.7fr 0.8fr' }}>
                        <span>Orden</span>
                        <span>Nombre</span>
                        <span>Celular</span>
                        <span>Dirección</span>
                        <span>Pago</span>
                        <span>Fecha</span>
                        <span className="text-right">Total</span>
                        <span className="text-right">Estado</span>
                      </div>
                      {pedidos
                        .filter((p) => pedidosFiltro === 'todos' || p.estado === pedidosFiltro)
                        .map((pedido, idx, arr) => (
                          <div key={pedido.firestoreId}
                            className={`grid min-w-[700px] gap-2 px-4 py-3 items-center hover:bg-gray-50 transition-colors cursor-pointer ${
                              idx < arr.length - 1 ? 'border-b border-gray-100' : ''
                            }`}
                            style={{ gridTemplateColumns: '1fr 1.4fr 1fr 1.4fr 0.8fr 0.8fr 0.7fr 0.8fr' }}
                            onClick={() => setSelectedPedido(pedido.firestoreId)}
                          >
                            <span className="font-bold text-black text-xs tracking-wider">{pedido.numeroOrden}</span>
                            <span className="text-xs text-gray-700 truncate">{pedido.cliente?.nombres || '—'}</span>
                            <span className="text-xs text-gray-600">{pedido.cliente?.celular || '—'}</span>
                            <span className="text-xs text-gray-600 truncate" title={pedido.cliente?.direccion}>{pedido.cliente?.direccion || '—'}</span>
                            <span className="text-xs text-gray-600 truncate">{pedido.formaPago || '—'}</span>
                            <span className="text-xs text-gray-400">
                              {pedido.createdAt?.toDate
                                ? pedido.createdAt.toDate().toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })
                                : 'Recién'}
                            </span>
                            <span className="text-xs font-bold text-black text-right">{formatPrecio(pedido.total)}</span>
                            <div className="flex justify-end">
                              <button
                                onClick={(e) => { e.stopPropagation(); toggleEstadoPedido(pedido.firestoreId, pedido.estado); }}
                                className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full border transition-all ${
                                  pedido.estado === 'pagado'
                                    ? 'bg-green-50 border-green-300 text-green-700 hover:bg-green-100'
                                    : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'
                                }`}
                              >
                                {pedido.estado === 'pagado'
                                  ? <><CheckCircle2 size={10} /> Pagado</>
                                  : <><XCircle size={10} /> Sin pagar</>}
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── TAB: PRODUCTOS ── */}
        {tab === 'productos' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Formulario agregar/editar */}
            <div className={`bg-white rounded-xl border-2 p-5 ${ editingProdId ? 'border-amarillo' : 'border-gray-200' }`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-black flex items-center gap-2">
                  {editingProdId ? <><Pencil size={15} /> Editar producto</> : <><Plus size={15} /> Agregar producto</>}
                </h2>
                {editingProdId && (
                  <button type="button" onClick={() => { setEditingProdId(null); setProdForm(EMPTY_P); setNewVariante(EMPTY_VAR); }}
                    className="text-xs font-bold text-gray-500 hover:text-black px-3 py-1.5 rounded-full border border-gray-200 hover:border-black transition-colors">
                    Cancelar
                  </button>
                )}
              </div>
              <form
                onSubmit={handleAgregarProducto}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.preventDefault();
                }}
                className="flex flex-col gap-3"
              >
                <Field label="Nombre *">
                  <input className={inp} value={prodForm.nombre} onChange={(e) => setProdForm((f) => ({ ...f, nombre: e.target.value }))} placeholder="Nombre del producto" required />
                </Field>
                <Field label="Precio (COP)">
                  <input className={inp} type="number" value={prodForm.precio} onChange={(e) => setProdForm((f) => ({ ...f, precio: e.target.value }))} placeholder="59000" />
                </Field>
                <Field label="Descripción">
                  <input className={inp} value={prodForm.descripcion} onChange={(e) => setProdForm((f) => ({ ...f, descripcion: e.target.value }))} placeholder="Descripción breve" />
                </Field>
                <Field label="Temporadas (selecciona una o varias)">
                  <div className="flex flex-col gap-1.5 border border-gray-200 rounded-lg p-3">
                    {temporadas.map((t) => {
                      const cats = prodForm.categorias || [];
                      const checked = cats.includes(t.id);
                      return (
                        <label key={t.id} className="flex items-center gap-2.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setProdForm((f) => {
                                const prev = f.categorias || [];
                                return {
                                  ...f,
                                  categorias: checked
                                    ? prev.filter((c) => c !== t.id)
                                    : [...prev, t.id],
                                };
                              })
                            }
                            className="w-3.5 h-3.5 accent-black"
                          />
                          <span className="text-sm text-gray-700 font-medium">{t.nombre}</span>
                        </label>
                      );
                    })}
                  </div>
                  {(prodForm.categorias || []).length === 0 && (
                    <p className="text-xs text-red-500 mt-1">Selecciona al menos una temporada</p>
                  )}
                </Field>
                <Field label="Imagen">
                  <div className="flex gap-2 items-center mb-1">
                    <button type="button" onClick={() => prodFileRef.current.click()} disabled={prodImgUploading}
                      className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-50">
                      {prodImgUploading ? <><Loader2 size={12} className="animate-spin" />{prodImgProgress}%</> : <><Upload size={12} />Subir</>}
                    </button>
                    {prodForm.imagen && <img src={prodForm.imagen} className="h-10 w-10 object-cover rounded-md border border-gray-200" alt="preview" />}
                  </div>
                  <input className={inp} value={prodForm.imagen} onChange={(e) => setProdForm((f) => ({ ...f, imagen: e.target.value }))} placeholder="O pega URL de imagen" />
                </Field>
                {/* ── Variantes ── */}
                <Field label="Variantes (ej. Talla, Color)">
                  {/* Existing variants */}
                  {(prodForm.variantes || []).length > 0 && (
                    <div className="flex flex-col gap-1.5 mb-2">
                      {(prodForm.variantes || []).map((v, i) => (
                        <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-bold text-black">{v.nombre}:</span>
                            <span className="text-xs text-gray-500 ml-1.5">{v.opciones.join(', ')}</span>
                          </div>
                          <button type="button"
                            onClick={() => setProdForm((f) => ({ ...f, variantes: f.variantes.filter((_, j) => j !== i) }))}
                            className="p-1 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0">
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* New variant builder */}
                  <div className="flex flex-col gap-2 border border-dashed border-gray-200 rounded-lg p-3">
                    <input
                      className={inp}
                      value={newVariante.nombre}
                      onChange={(e) => setNewVariante((v) => ({ ...v, nombre: e.target.value }))}
                      placeholder="Nombre de variante (ej. Talla)"
                    />
                    <input
                      className={inp}
                      value={newVariante.opciones}
                      onChange={(e) => setNewVariante((v) => ({ ...v, opciones: e.target.value }))}
                      placeholder="Opciones separadas por coma (ej. S, M, L, XL)"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          e.stopPropagation();
                          handleAddVariante();
                        }
                      }}
                    />
                    <button type="button" onClick={handleAddVariante}
                      disabled={!newVariante.nombre.trim() || !newVariante.opciones.trim()}
                      className="flex items-center justify-center gap-1.5 text-xs font-bold bg-gray-100 hover:bg-gray-200 disabled:opacity-40 py-2 rounded-lg transition-colors">
                      <Plus size={12} /> Agregar variante
                    </button>
                  </div>
                </Field>

                <button type="submit" disabled={savingP || !prodForm.nombre.trim()}
                  className={`mt-1 flex items-center justify-center gap-2 font-bold py-2.5 rounded-xl transition-colors disabled:opacity-50 ${
                    editingProdId ? 'bg-amarillo text-black hover:bg-yellow-400' : 'bg-black text-amarillo hover:bg-gray-900'
                  }`}>
                  {savingP ? <Loader2 size={14} className="animate-spin" /> : editingProdId ? <Check size={14} /> : <Plus size={14} />}
                  {savingP ? 'Guardando...' : editingProdId ? 'Guardar cambios' : 'Agregar producto'}
                </button>
                {prodSaveError && (
                  <p className="text-xs text-red-600 font-semibold mt-2">{prodSaveError}</p>
                )}
              </form>
            </div>

            {/* Lista de productos */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-black flex items-center gap-2"><Package size={15} /> Productos ({allProductos.length})</h2>
                <select className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 outline-none" value={prodFiltro} onChange={(e) => setProdFiltro(e.target.value)}>
                  <option value="todos">Todas</option>
                  {temporadas.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-2 max-h-[520px] overflow-y-auto pr-1">
                {prodsFiltrados.length === 0 && <p className="text-gray-400 text-sm text-center py-8">No hay productos en esta categoría</p>}
                {prodsFiltrados.map((p) => (
                  <div key={p._static ? `static-${p.id}` : p.id} className={`flex items-center gap-3 p-2 rounded-lg border transition-colors ${
                    editingProdId === p.id ? 'border-amarillo bg-yellow-50' : 'border-gray-100 hover:border-gray-200'
                  }`}>
                    {p.imagen
                      ? <img src={p.imagen} alt={p.nombre} className="w-12 h-12 object-cover rounded-lg flex-shrink-0" />
                      : <div className="w-12 h-12 bg-gray-100 rounded-lg flex-shrink-0 flex items-center justify-center"><Package size={18} className="text-gray-300" /></div>
                    }
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-black text-sm truncate">{p.nombre}</p>
                      <p className="text-gray-500 text-xs">
                        {p.precio ? `$${Number(p.precio).toLocaleString('es-CO')}` : 'Sin precio'}
                        {' · '}{getProdCategorias(p).join(', ')}
                        {p._static && <span className="ml-1 text-[9px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded-full font-bold">estático</span>}
                      </p>
                      {(p.variantes || (p.tallas ? [{ nombre: 'Talla', opciones: p.tallas }] : [])).length > 0 && (
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          {(p.variantes || [{ nombre: 'Talla', opciones: p.tallas }]).map((v) => `${v.nombre}: ${v.opciones.join(', ')}`).join(' · ')}
                        </p>
                      )}
                    </div>
                    {!p._static && (
                      <button onClick={() => handleEditarProducto(p)}
                        className="p-1.5 rounded-lg hover:bg-yellow-50 text-gray-400 hover:text-amarillo transition-colors flex-shrink-0">
                        <Pencil size={14} />
                      </button>
                    )}
                    {!p._static && (
                      <button onClick={() => { if (window.confirm('¿Eliminar producto?')) eliminarProducto(p.id); }}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        {/* ── MODAL AGREGAR PRODUCTO ── */}
        {showAddProductModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <h3 className="text-lg font-bold text-black">Agregar producto al pedido</h3>
                <button onClick={() => setShowAddProductModal(false)} className="p-2 text-gray-400 hover:text-black transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              {/* Search */}
              <div className="p-4 border-b border-gray-200">
                <input
                  type="text" placeholder="Buscar productos..."
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2 text-sm outline-none focus:border-black transition-colors"
                  autoFocus
                />
              </div>
              
              {/* Products Grid */}
              <div className="flex-1 overflow-y-auto p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {allProductos
                    .filter((ap) => !modalSearch || ap.nombre.toLowerCase().includes(modalSearch.toLowerCase()))
                    .map((ap) => {
                      const opciones = ap.tallas || ap.variantes?.find(v => v.nombre?.toLowerCase().includes('talla'))?.opciones || ap.variantes?.[0]?.opciones || [];
                      const isSelected = selectedModalProd?.id === ap.id;
                      return (
                        <div key={ap.id}
                          className={`border-2 rounded-xl p-3 cursor-pointer transition-all ${
                            isSelected ? 'border-black bg-gray-50' : 'border-gray-200 hover:border-gray-400'
                          }`}
                          onClick={() => {
                            setSelectedModalProd(ap);
                            setSelectedVariant(opciones[0] || '');
                          }}
                        >
                          {ap.imagen && (
                            <img src={ap.imagen} alt={ap.nombre}
                              className="w-full h-24 object-contain bg-gray-50 rounded-lg mb-2" />
                          )}
                          <p className="text-sm font-bold text-black truncate">{ap.nombre}</p>
                          <p className="text-xs text-gray-500 mt-1">{formatPrecio(ap.precio)}</p>
                          {opciones.length > 0 && (
                            <p className="text-[10px] text-gray-400 mt-1">
                              {ap.variantes?.[0]?.nombre || 'Tallas'}: {opciones.join(', ')}
                            </p>
                          )}
                        </div>
                      );
                    })
                  }
                </div>
              </div>
              
              {/* Selection Panel */}
              {selectedModalProd && (
                <div className="border-t border-gray-200 p-4 bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <p className="text-sm font-bold text-black">{selectedModalProd.nombre}</p>
                      <p className="text-xs text-gray-500">{formatPrecio(selectedModalProd.precio)}</p>
                    </div>
                    
                    {/* Variant Selection */}
                    {(() => {
                      const opciones = selectedModalProd.tallas || selectedModalProd.variantes?.find(v => v.nombre?.toLowerCase().includes('talla'))?.opciones || selectedModalProd.variantes?.[0]?.opciones || [];
                      return opciones.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-600">
                            {selectedModalProd.variantes?.[0]?.nombre || 'Talla'}:
                          </span>
                          <select
                            value={selectedVariant}
                            onChange={(e) => setSelectedVariant(e.target.value)}
                            className="border border-gray-200 rounded-lg px-2 py-1 text-xs outline-none focus:border-black bg-white"
                          >
                            {opciones.map((op) => (
                              <option key={op} value={op}>{op}</option>
                            ))}
                          </select>
                        </div>
                      ) : null;
                    })()}
                    
                    {/* Quantity */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-600">Cantidad:</span>
                      <input
                        type="number" min="1" value={modalQty}
                        onChange={(e) => setModalQty(Math.max(1, Number(e.target.value)))}
                        className="w-16 border border-gray-200 rounded-lg px-2 py-1 text-xs text-center outline-none focus:border-black"
                      />
                    </div>
                    
                    {/* Add Button */}
                    <button
                      onClick={() => {
                        setEditingPedidoData((d) => ({
                          ...d,
                          items: [...d.items, {
                            id: selectedModalProd.id,
                            nombre: selectedModalProd.nombre,
                            imagen: selectedModalProd.imagen || '',
                            precio: selectedModalProd.precio,
                            cantidad: modalQty,
                            talla: selectedVariant,
                          }],
                        }));
                        setShowAddProductModal(false);
                        setModalSearch('');
                        setSelectedModalProd(null);
                        setSelectedVariant('');
                        setModalQty(1);
                      }}
                      className="flex items-center gap-1.5 bg-black text-amarillo px-4 py-2 rounded-lg hover:bg-gray-900 transition-colors text-xs font-bold"
                    >
                      <Plus size={14} /> Agregar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </main>
    </div>
  );
}
