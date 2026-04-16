import { createContext, useContext, useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, collection, addDoc, deleteDoc, updateDoc, getDocs, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { temporadas as predefinidas, DEFAULT_TEMPORADA_ID } from '../data/temporadas';

const TemporadaContext = createContext(null);
const SETTINGS_DOC = doc(db, 'settings', 'temporada');

export function TemporadaProvider({ children }) {
  const [activeId, setActiveId] = useState(DEFAULT_TEMPORADA_ID);
  const [imageOverrides, setImageOverrides] = useState({});
  const [customTemporadas, setCustomTemporadas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => onSnapshot(SETTINGS_DOC, (snap) => {
    if (snap.exists()) setActiveId(snap.data().activeId || DEFAULT_TEMPORADA_ID);
    setLoading(false);
  }), []);

  useEffect(() => onSnapshot(collection(db, 'temporadas'), (snap) => {
    const overrides = {};
    snap.forEach((d) => { overrides[d.id] = d.data(); });
    setImageOverrides(overrides);
  }), []);

  useEffect(() => onSnapshot(collection(db, 'customTemporadas'), (snap) => {
    const list = [];
    snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
    setCustomTemporadas(list);
  }), []);

  useEffect(() => onSnapshot(collection(db, 'productos'), (snap) => {
    const list = [];
    snap.forEach((d) => list.push({ ...d.data(), id: d.id }));
    setProductos(list);
  }), []);

  const allTemporadas = [...predefinidas, ...customTemporadas];
  const base = allTemporadas.find((t) => t.id === activeId) || predefinidas[0];
  const override = imageOverrides[activeId] || {};
  const temporadaActiva = { ...base, ...override };

  const habilitadaMap = {};
  allTemporadas.forEach((t) => {
    const isCustom = customTemporadas.some((c) => c.id === t.id);
    habilitadaMap[t.id] = isCustom
      ? t.habilitada !== false
      : imageOverrides[t.id]?.habilitada !== false;
  });

  async function cambiarTemporada(id) {
    setActiveId(id);
    await setDoc(SETTINGS_DOC, { activeId: id }, { merge: true });
  }

  async function actualizarImagenTemporada(id, heroBg) {
    const r = doc(db, 'temporadas', id);
    await setDoc(r, { heroBg }, { merge: true });
    setImageOverrides((prev) => ({ ...prev, [id]: { ...prev[id], heroBg } }));
  }

  async function crearTemporada(data) {
    const slug = data.nombre.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const id = `custom-${slug}-${Date.now()}`;
    await setDoc(doc(db, 'customTemporadas', id), { ...data, id, ctaLink: `/categoria/${id}` });
    return id;
  }

  async function toggleHabilitada(id, nuevoValor) {
    const isCustom = customTemporadas.some((c) => c.id === id);
    if (isCustom) {
      await setDoc(doc(db, 'customTemporadas', id), { habilitada: nuevoValor }, { merge: true });
    } else {
      await setDoc(doc(db, 'temporadas', id), { habilitada: nuevoValor }, { merge: true });
      setImageOverrides((prev) => ({ ...prev, [id]: { ...prev[id], habilitada: nuevoValor } }));
    }
  }

  async function eliminarTemporadaCustom(id) {
    const snap = await getDocs(collection(db, 'productos'));
    const batch = writeBatch(db);
    snap.forEach((d) => {
      const cats = Array.isArray(d.data().categorias) ? d.data().categorias : [];
      if (cats.includes(id)) {
        batch.update(d.ref, { categorias: cats.filter((c) => c !== id) });
      }
    });
    await batch.commit();
    await deleteDoc(doc(db, 'customTemporadas', id));
    if (activeId === id) await cambiarTemporada(DEFAULT_TEMPORADA_ID);
  }

  async function agregarProducto(data) {
    await addDoc(collection(db, 'productos'), { ...data, creadoEn: Date.now() });
  }

  async function eliminarProducto(id) {
    await deleteDoc(doc(db, 'productos', id));
  }

  async function actualizarProducto(id, data) {
    await updateDoc(doc(db, 'productos', id), data);
  }

  return (
    <TemporadaContext.Provider value={{
      temporadaActiva, activeId,
      cambiarTemporada, actualizarImagenTemporada,
      crearTemporada, eliminarTemporadaCustom, toggleHabilitada,
      agregarProducto, eliminarProducto, actualizarProducto,
      temporadas: allTemporadas,
      customTemporadas, productos, imageOverrides, habilitadaMap, loading,
    }}>
      {children}
    </TemporadaContext.Provider>
  );
}

export function useTemporada() {
  return useContext(TemporadaContext);
}
