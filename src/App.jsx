import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { TemporadaProvider } from './context/TemporadaContext'
import { CartProvider } from './context/CartContext'
import CartDrawer from './components/CartDrawer'
import Header from './components/Header'
import Footer from './components/Footer'
import WhatsAppButton from './components/WhatsAppButton'
import Home from './pages/Home'
import Colombia from './pages/Colombia'
import DiaDeLaMadre from './pages/DiaDeLaMadre'
import Jugueteria from './pages/Jugueteria'
import Tienda from './pages/Tienda'
import Contacto from './pages/Contacto'
import Nosotros from './pages/Nosotros'
import Admin from './pages/Admin'
import ProductoPage from './pages/ProductoPage'
import CategoriaPage from './pages/CategoriaPage'

function AppLayout() {
  const { pathname } = useLocation();
  const isAdmin = pathname === '/admin';

  return (
    <div className={`flex flex-col min-h-screen font-montserrat ${isAdmin ? '' : 'bg-crema'}`}>
      {!isAdmin && <Header />}
      {!isAdmin && <CartDrawer />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/colombia" element={<Colombia />} />
        <Route path="/dia-de-la-madre" element={<DiaDeLaMadre />} />
        <Route path="/jugueteria" element={<Jugueteria />} />
        <Route path="/tienda" element={<Tienda />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/nosotros" element={<Nosotros />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/producto/:id" element={<ProductoPage />} />
        <Route path="/categoria/:id" element={<CategoriaPage />} />
        <Route path="*" element={<Home />} />
      </Routes>
      {!isAdmin && <Footer />}
      {!isAdmin && <WhatsAppButton />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <TemporadaProvider>
        <CartProvider>
          <AppLayout />
        </CartProvider>
      </TemporadaProvider>
    </BrowserRouter>
  )
}

export default App
