/*
  App.jsx define la estructura principal de la app.

  El estado del carrito ya no vive acá: lo administra CartProvider a través
  de useCart. App solo compone el layout, las rutas y el estado de la orden
  que viaja entre checkout y las páginas de resultado.

  La navegación usa React Router con <Routes>. Todas las páginas cuelgan de
  MainLayout, que aporta navbar y footer.

  Nota: la nota que decía que App navegaba con un estado `vista` quedó vieja;
  el router ya está integrado desde la Rama 3.
*/

import { BrowserRouter, Navigate, Route, Routes, useParams } from "react-router-dom"
import { AuthProvider } from './context/AuthProvider'
import { CartProvider } from './context/CartProvider'
import MainLayout from './layouts/MainLayout'
import CatalogPage from './pages/CatalogPage'
import CategoriesPage from './pages/CategoriesPage'
import OffersPage from './pages/OffersPage'
import HomePage from './pages/HomePage'
import CartPage from './pages/CartPage'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import ProductDetailPage from './pages/ProductDetailPage'
import RequireAdmin from './components/RequireAdmin'
import AdminUsersPage from './pages/admin/AdminUsersPage'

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
        <Route path="carrito" element={<CartPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="perfil" element={<ProfilePage />} />
        <Route
          path="admin/usuarios"
          element={
            <RequireAdmin>
              <AdminUsersPage />
            </RequireAdmin>
          }
        />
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
        <CartProvider>
          <AppRoutes />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App




