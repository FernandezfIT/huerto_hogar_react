import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import App from './App'

beforeEach(() => {
  localStorage.clear()
  window.history.pushState({}, '', '/')
})

test('flujo basico: home -> catalogo -> carrito', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('link', { name: /catalogo/i }))
  await user.click(screen.getAllByRole('button', { name: /agregar.*al carrito/i })[0])

  expect(screen.getByRole('link', { name: /carrito\s*1/i })).toBeInTheDocument()
  expect(localStorage.getItem('huerto-hogar-cart')).toContain('FR001')

  await user.click(screen.getByRole('link', { name: /carrito\s*1/i }))

  expect(screen.getByRole('heading', { name: /carrito de compras/i })).toBeInTheDocument()
  expect(screen.getByText('Manzanas Fuji')).toBeInTheDocument()
  expect(screen.getByText(/total orientativo/i)).toHaveTextContent('$990')
  expect(screen.getByText(/compra no implementada en esta entrega/i)).toBeInTheDocument()
}, 20000)

test('el carrito recuperado de localStorage aparece al cargar', async () => {
  const user = userEvent.setup()

  const { unmount } = render(<App />)
  await user.click(screen.getByRole('link', { name: /catalogo/i }))
  await user.click(screen.getAllByRole('button', { name: /agregar.*al carrito/i })[0])
  unmount()

  window.history.pushState({}, '', '/')
  render(<App />)
  expect(screen.getByRole('link', { name: /carrito\s*1/i })).toBeInTheDocument()
})

test('flujo: catalogo -> detalle -> carrito', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('link', { name: /catalogo/i }))
  await user.click(screen.getByRole('link', { name: /manzanas fuji/i }))

  expect(screen.getByRole('heading', { name: /^manzanas fuji$/i })).toBeInTheDocument()

  await user.click(
    screen.getByRole('button', { name: /agregar manzanas fuji al carrito/i }),
  )

  expect(screen.getByRole('link', { name: /carrito\s*1/i })).toBeInTheDocument()
}, 20000)

test('un id de producto desconocido avisa y no rompe la app', async () => {
  window.history.pushState({}, '', '/producto/NO001')
  render(<App />)

  expect(
    screen.getByRole('heading', { name: /no encontramos ese producto/i }),
  ).toBeInTheDocument()
})

test('la vista de categorias lleva al catalogo filtrado', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('link', { name: /catalogo/i }))
  await user.click(screen.getByRole('button', { name: /ver categorías/i }))

  expect(screen.getByRole('heading', { name: /^categorías$/i })).toBeInTheDocument()

  await user.click(screen.getByRole('link', { name: /ver productos de verduras orgánicas/i }))

  expect(screen.getAllByRole('button', { name: /agregar.*al carrito/i })).toHaveLength(3)
}, 20000)

test('la vista de ofertas muestra solo los productos en oferta', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.click(screen.getByRole('link', { name: /catalogo/i }))
  await user.click(screen.getByRole('button', { name: /ver ofertas/i }))

  expect(screen.getByRole('heading', { name: /ofertas de la semana/i })).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /agregar.*al carrito/i })).toHaveLength(3)
})
