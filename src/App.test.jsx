import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { resetCsrfToken } from './services/httpClient'
import { productosApi } from './test/fakeProductService'

// Catálogo fixture de A. AuthProvider, servicios C4, HTTP/CSRF y vistas son reales;
// fetch está simulado: estos tests NO acreditan cookies/servidor/BD/navegador real.
vi.mock('./services/productService', () => import('./test/fakeProductService'))
const accounts = {
  'admin.demo': { id: 1, username: 'admin.demo', rol: 'ADMIN', expiraEn: '2026-12-01T20:00:00Z' },
  'vendedor.demo': { id: 2, username: 'vendedor.demo', rol: 'VENDEDOR', expiraEn: '2026-12-01T20:00:00Z' },
  'cliente.demo': { id: 3, username: 'cliente.demo', rol: 'CLIENTE', expiraEn: '2026-12-01T20:00:00Z' },
}
const warning = 'Órdenes de demostración; no generadas por compras en esta entrega.'
const order = { id: 'DEMO-001', fecha: '2026-11-01T10:00:00Z', estado: 'DEMO', origen: 'DEMO', total: 2900, advertencia: warning }
let api
function cartFixture() {
  const rows = api.carts.get(api.user.username) ?? new Map()
  const lineas = [...rows.entries()].map(([id, cantidad]) => {
    const producto = { ...productosApi.find(p => p.id === id) }, precioUnitario = producto.precioOferta ?? producto.precio
    return { producto, cantidad, precioUnitario, subtotal: cantidad * precioUnitario, disponible: cantidad <= producto.stock }
  })
  return { lineas, totalUnidades: lineas.reduce((n, l) => n + l.cantidad, 0), total: lineas.reduce((n, l) => n + l.subtotal, 0), advertencias: [] }
}
function reply(body, status = 200) { return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }) }
beforeEach(() => {
  localStorage.clear(); window.history.pushState({}, '', '/'); resetCsrfToken()
  api = { user: null, meFailure: null, ordersFailure: null, logoutFailure: null, carts: new Map() }
  vi.stubGlobal('fetch', vi.fn(async (url, options) => {
    const path = String(url)
    expect(options.credentials).toBe('same-origin'); expect(options.headers.Authorization).toBeUndefined()
    if (path === '/api/v1/auth/csrf') return reply({ token: 'csrf-fixture', headerName: 'X-XSRF-TOKEN' })
    if (['POST', 'PUT', 'DELETE'].includes(options.method)) expect(options.headers['X-XSRF-TOKEN']).toBe('csrf-fixture')
    if (path.startsWith('/api/v1/carrito')) {
      if (!api.user) return reply({ codigo: 'NO_AUTENTICADO' }, 401)
      if (!['ADMIN', 'CLIENTE'].includes(api.user.rol)) return reply({ codigo: 'ACCESO_DENEGADO' }, 403)
      if (options.method === 'GET') return reply(cartFixture())
      const payload = options.body ? JSON.parse(options.body) : null
      const id = options.method === 'POST' ? payload.productoId : path.split('/').at(-1)
      const product = productosApi.find(p => p.id === id)
      const rows = api.carts.get(api.user.username) ?? new Map()
      if (options.method === 'DELETE') { rows.delete(id); api.carts.set(api.user.username, rows); return reply(null, 204) }
      if (!product || (options.method === 'PUT' && !rows.has(id))) return reply({ codigo: 'RECURSO_NO_ENCONTRADO' }, 404)
      const quantity = payload.cantidad + (options.method === 'POST' ? rows.get(id) ?? 0 : 0)
      if (quantity > product.stock) return reply({ codigo: 'STOCK_INSUFICIENTE' }, 409)
      rows.set(id, quantity); api.carts.set(api.user.username, rows); return reply(cartFixture())
    }
    if (path === '/api/v1/usuarios/me') return api.meFailure ? reply({ codigo: 'SERVICIO_NO_DISPONIBLE' }, api.meFailure)
      : api.user ? reply(api.user) : reply({ codigo: 'NO_AUTENTICADO' }, 401)
    if (path === '/api/v1/auth/login') {
      const body = JSON.parse(options.body)
      if (body.password !== 'fixture-only' || !accounts[body.username]) return reply({ codigo: 'NO_AUTENTICADO' }, 401)
      api.user = accounts[body.username]; return reply(api.user)
    }
    if (path === '/api/v1/auth/logout') {
      if (api.logoutFailure) return reply({ codigo: 'CSRF_INVALIDO', mensaje: 'Fallo CSRF de fixture' }, api.logoutFailure)
      api.user = null; return reply(null, 204)
    }
    if (path === '/api/v1/auth/renovar') {
      api.user = { ...api.user, expiraEn: '2026-12-01T20:15:00Z' }; return reply(api.user)
    }
    if (path === '/api/v1/ordenes') return api.ordersFailure ? reply({ codigo: 'ACCESO_DENEGADO' }, api.ordersFailure) : reply([order])
    if (path === '/api/v1/ordenes/DEMO-001') return reply({ ...order, lineas: [
      { productoId: 'FR001', nombreProducto: 'Manzanas Fuji', cantidad: 2, precioUnitario: 950, subtotal: 1900 },
      { productoId: 'FR002', nombreProducto: 'Naranjas Valencia', cantidad: 1, precioUnitario: 1000, subtotal: 1000 },
    ] })
    if (path.startsWith('/api/v1/ordenes/')) return reply({ codigo: 'RECURSO_NO_ENCONTRADO' }, 404)
    throw new Error('Petición no prevista en fixture: ' + path)
  }))
})
afterEach(() => vi.unstubAllGlobals())
async function loginAs(user, username = 'admin.demo') {
  await screen.findByRole('heading', { name: /iniciar sesion/i })
  await waitFor(() => expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled())
  await user.type(screen.getByLabelText('Usuario'), username)
  await user.type(screen.getByLabelText('Contrasena'), 'fixture-only')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

test('home -> catálogo asíncrono -> agregar como invitado solicita login, no guarda carrito', async () => {
  const user = userEvent.setup(); render(<App />)
  await user.click(screen.getByRole('link', { name: /catalogo/i }))
  await user.click((await screen.findAllByRole('button', { name: /agregar.*al carrito/i }))[0])
  expect(await screen.findByRole('heading', { name: /iniciar sesion/i })).toBeInTheDocument()
  expect(localStorage.getItem('huerto-hogar-cart')).toBeNull()
})
test('carrito antiguo no se restaura en App ni se borra o migra al recargar', async () => {
  const previous = JSON.stringify([{ id: 'FR001', cantidad: 9, precio: 123 }]); localStorage.setItem('huerto-hogar-cart', previous)
  api.user = accounts['cliente.demo']; window.history.pushState({}, '', '/carrito')
  const { unmount } = render(<App />)
  expect(await screen.findByRole('heading', { name: /carrito de compras/i })).toBeInTheDocument()
  await screen.findByText('El carrito está vacío')
  expect(screen.queryByText('Manzanas Fuji')).not.toBeInTheDocument(); expect(localStorage.getItem('huerto-hogar-cart')).toBe(previous)
  unmount(); render(<App />)
  await screen.findByText('El carrito está vacío')
  expect(localStorage.getItem('huerto-hogar-cart')).toBe(previous)
  expect(fetch.mock.calls.some(([url]) => String(url) === '/api/v1/carrito')).toBe(true)
})
test('catálogo -> detalle asíncrono -> agregar como invitado solicita login sin falso éxito', async () => {
  const user = userEvent.setup(); render(<App />)
  await user.click(screen.getByRole('link', { name: /catalogo/i }))
  await user.click(await screen.findByRole('link', { name: /manzanas fuji/i }))
  await screen.findByRole('heading', { name: /^manzanas fuji$/i })
  await user.click(screen.getByRole('button', { name: /agregar manzanas fuji al carrito/i }))
  expect(await screen.findByRole('heading', { name: /iniciar sesion/i })).toBeInTheDocument()
  expect(localStorage.getItem('huerto-hogar-cart')).toBeNull()
})
test('producto desconocido espera404 asíncrono y avisa sin romper la App', async () => {
  window.history.pushState({}, '', '/producto/NO001'); render(<App />)
  expect(await screen.findByRole('heading', { name: /no encontramos ese producto/i })).toBeInTheDocument()
})
test('categorías sigue funcionando con el provider real A y carga asíncrona', async () => {
  const user = userEvent.setup(); render(<App />)
  await user.click(screen.getByRole('link', { name: /catalogo/i }))
  await user.click(await screen.findByRole('button', { name: /ver categorías/i }))
  await user.click(await screen.findByRole('link', { name: /ver productos de verduras orgánicas/i }))
  expect(await screen.findAllByRole('button', { name: /agregar.*al carrito/i })).toHaveLength(3)
})
test('ofertas conserva filtro real de A sin fallback de producción', async () => {
  const user = userEvent.setup(); render(<App />)
  await user.click(screen.getByRole('link', { name: /catalogo/i }))
  await user.click(await screen.findByRole('button', { name: /ver ofertas/i }))
  await screen.findByRole('heading', { name: /ofertas de la semana/i })
  expect(await screen.findAllByRole('button', { name: /agregar.*al carrito/i })).toHaveLength(3)
})
test('login y renovación explícita pasan por servicios C4/CSRF; logout confirmado vuelve invitado', async () => {
  const user = userEvent.setup(); window.history.pushState({}, '', '/login'); render(<App />)
  await loginAs(user)
  await screen.findByRole('heading', { name: /mi perfil/i })
  await user.click(screen.getByRole('button', { name: /renovar sesión/i }))
  expect(await screen.findByText('2026-12-01T20:15:00Z')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Salir' }))
  await screen.findByRole('heading', { name: /iniciar sesion/i })
  expect(screen.queryByRole('link', { name: 'admin.demo' })).not.toBeInTheDocument()
  expect(localStorage.length).toBe(0)
})
test('cookie de sesión representada por getMe restaura perfil al cargar, sin token JS', async () => {
  api.user = accounts['cliente.demo']; window.history.pushState({}, '', '/perfil'); render(<App />)
  expect(await screen.findByRole('heading', { name: /mi perfil/i })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'cliente.demo' })).toBeInTheDocument()
  expect(fetch.mock.calls.some(([url]) => String(url).endsWith('/usuarios/me'))).toBe(true)
})
test('error503 de identidad no redirige como invitado; revalidar no repite POST', async () => {
  api.meFailure = 503; window.history.pushState({}, '', '/perfil'); const user = userEvent.setup(); render(<App />)
  expect(await screen.findByText(/identidad sin confirmar/i)).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: /iniciar sesion/i })).not.toBeInTheDocument()
  api.meFailure = null; api.user = accounts['cliente.demo']
  await user.click(screen.getByRole('button', { name: /revalidar identidad/i }))
  expect(await screen.findByRole('heading', { name: /mi perfil/i })).toBeInTheDocument()
  expect(fetch.mock.calls.some(([, options]) => options.method === 'POST')).toBe(false)
})
test('logout403 no anuncia cierre ni elimina la identidad confirmada', async () => {
  api.user = accounts['admin.demo']; api.logoutFailure = 403; const user = userEvent.setup(); render(<App />)
  await user.click(await screen.findByRole('button', { name: 'Salir' }))
  expect(await screen.findByText(/no se confirmó el cierre/i)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'admin.demo' })).toBeInTheDocument()
})
test('Vendedor accede a órdenes y precios históricos, sin carrito/Swagger/usuarios', async () => {
  api.user = accounts['vendedor.demo']; window.history.pushState({}, '', '/ordenes'); const user = userEvent.setup(); render(<App />)
  await user.click(await screen.findByRole('link', { name: 'DEMO-001' }))
  await screen.findByRole('heading', { name: 'DEMO-001' })
  expect(screen.getByText('$950')).toBeInTheDocument(); expect(screen.getByText(warning)).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /carrito|swagger|usuarios/i })).not.toBeInTheDocument()
})
test('Cliente forzando órdenes no carga datos protegidos', async () => {
  api.user = accounts['cliente.demo']; window.history.pushState({}, '', '/ordenes'); render(<App />)
  expect(await screen.findByText('Acceso denegado.')).toBeInTheDocument()
  expect(fetch.mock.calls.some(([url]) => String(url).includes('/api/v1/ordenes'))).toBe(false)
})
test('Vendedor forzando carrito no obtiene carrito local ni API', async () => {
  api.user = accounts['vendedor.demo']; window.history.pushState({}, '', '/carrito'); render(<App />)
  expect(await screen.findByText('Acceso denegado.')).toBeInTheDocument()
  expect(screen.queryByText(/carrito persistido no disponible/i)).not.toBeInTheDocument()
})
test('404 de orden se distingue de lista vacía y no inventa detalle', async () => {
  api.user = accounts['admin.demo']; window.history.pushState({}, '', '/ordenes/DEMO-AUSENTE'); render(<App />)
  expect(await screen.findByText('Orden no encontrada.')).toBeInTheDocument()
  expect(screen.queryByText('Manzanas Fuji')).not.toBeInTheDocument()
})
test('403 de API órdenes permanece error de permisos, no logout o emptylist', async () => {
  api.user = accounts['admin.demo']; api.ordersFailure = 403; window.history.pushState({}, '', '/ordenes'); render(<App />)
  expect(await screen.findByText('Acceso denegado a las órdenes.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'admin.demo' })).toBeInTheDocument()
  expect(screen.queryByText('No hay órdenes para mostrar.')).not.toBeInTheDocument()
})
test('Cliente agrega mediante POST confirmado y ve el carrito servidor sin persistencia local', async () => {
  api.user = accounts['cliente.demo']; window.history.pushState({}, '', '/catalogo'); const user = userEvent.setup(); render(<App />)
  await screen.findByRole('link', { name: 'cliente.demo' })
  await user.click((await screen.findAllByRole('button', { name: /agregar.*al carrito/i }))[0])
  await user.click(await screen.findByRole('link', { name: /carrito\s*1/i }))
  await screen.findByRole('heading', { name: /carrito de compras/i })
  expect(screen.getByText('Manzanas Fuji')).toBeInTheDocument()
  expect(screen.getByText(/total orientativo/i)).toHaveTextContent('$990')
  expect(localStorage.getItem('huerto-hogar-cart')).toBeNull()
  const writes = fetch.mock.calls.filter(([url, options]) => String(url) === '/api/v1/carrito/lineas' && options.method === 'POST')
  expect(writes).toHaveLength(1); expect(JSON.parse(writes[0][1].body)).toEqual({ productoId: 'FR001', cantidad: 1 })
})
test('401 posterior al recuperar foco retira perfil protegido y confirma invitado', async () => {
  api.user = accounts['admin.demo']; window.history.pushState({}, '', '/perfil'); render(<App />)
  await screen.findByRole('heading', { name: /mi perfil/i })
  api.user = null
  act(() => window.dispatchEvent(new Event('focus')))
  expect(await screen.findByRole('heading', { name: /iniciar sesion/i })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'admin.demo' })).not.toBeInTheDocument()
})
test('pantalla antigua de usuarios no llama una API general inexistente', async () => {
  api.user = accounts['admin.demo']; window.history.pushState({}, '', '/admin/usuarios'); render(<App />)
  await screen.findByText(/lista de usuarios fuera del alcance/i)
  expect(fetch.mock.calls.some(([url]) => String(url) === '/api/v1/usuarios')).toBe(false)
})
