// Composición EV3: identidad real C4 + catálogo A. La API de carrito sigue
// pendiente de B: no montar el carrito local legado como si fuese autenticado.

import { BrowserRouter, Navigate, Route, Routes, useParams } from "react-router-dom"
import { AuthProvider } from './context/AuthProvider'
import { CatalogProvider } from './context/CatalogProvider'
import { PendingCartProvider } from './context/PendingCartProvider'
import MainLayout from './layouts/MainLayout'
import CatalogPage from './pages/CatalogPage'
import CategoriesPage from './pages/CategoriesPage'
import OffersPage from './pages/OffersPage'
import HomePage from './pages/HomePage'
import CartPage from './pages/CartPage'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import ProductDetailPage from './pages/ProductDetailPage'
import RequireRole from './components/RequireRole'
import OrdersPage from './pages/OrdersPage'
import OrderDetailPage from './pages/OrderDetailPage'

/*
  El id de la ficha viaja por props y no por useParams dentro de la página, para
  poder montar ProductDetailPage en un test sin router. Este adaptador es el
  único que conoce el parámetro de la ruta.
*/
function DetalleDeProducto() {
  const { id } = useParams()

  return <ProductDetailPage idDelProducto={id} />
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />
        <Route path="catalogo" element={<CatalogPage />} />
        <Route path="categorias" element={<CategoriesPage />} />
        <Route path="ofertas" element={<OffersPage />} />
        <Route path="producto/:id" element={<DetalleDeProducto />} />
        <Route path="carrito" element={<RequireRole allowed={['ADMIN', 'CLIENTE']}><CartPage /></RequireRole>} />
        <Route path="login" element={<LoginPage />} />
        <Route path="perfil" element={<RequireRole><ProfilePage /></RequireRole>} />
        <Route path="ordenes" element={<RequireRole allowed={['ADMIN', 'VENDEDOR']}><OrdersPage /></RequireRole>} />
        <Route path="ordenes/:id" element={<RequireRole allowed={['ADMIN', 'VENDEDOR']}><OrderDetailPage /></RequireRole>} />
        <Route path="admin/usuarios" element={<p>Lista de usuarios fuera del alcance actual. No hay una API general de usuarios habilitada.</p>} />
        <Route
          path="checkout"
          element={<Navigate to="/carrito" replace />}
        />
        <Route
          path="compra-exitosa"
          element={<Navigate to="/carrito" replace />}
        />
        <Route
          path="compra-fallida"
          element={<Navigate to="/carrito" replace />}
        />
        <Route
          path="registro"
          element={<Navigate to="/login" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CatalogProvider>
          <PendingCartProvider>
            <AppRoutes />
          </PendingCartProvider>
        </CatalogProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App




