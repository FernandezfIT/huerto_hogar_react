import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import AppNavbar from './AppNavbar'
import { AuthContext } from '../context/authContext'
import { CartContext } from '../context/cartContext'

function show(value = {}) {
  return render(<MemoryRouter><AuthContext.Provider value={{ user: null, status: 'anonymous', busy: false, logout: vi.fn(), ...value }}><CartContext.Provider value={{ hasSnapshot: true, count: 0 }}><AppNavbar /></CartContext.Provider></AuthContext.Provider></MemoryRouter>)
}
test('invitado tiene tienda/login, no un carrito simulado o herramientas Admin', () => {
  show()
  expect(screen.getByRole('link', { name: /huerto hogar/i })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /inicio/i })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /catalogo/i })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /login/i })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /carrito|swagger|usuarios|órdenes/i })).not.toBeInTheDocument()
})
test.each([
  ['ADMIN', true, true, true], ['CLIENTE', true, false, false], ['VENDEDOR', false, true, false],
])('navegación %s respeta carrito pendiente/órdenes/Swagger sin lista de usuarios', (rol, cart, orders, swagger) => {
  show({ user: { username: 'fixture', rol }, status: 'authenticated' })
  expect(Boolean(screen.queryByRole('link', { name: /carrito/i }))).toBe(cart)
  expect(Boolean(screen.queryByRole('link', { name: /órdenes/i }))).toBe(orders)
  expect(Boolean(screen.queryByRole('link', { name: /swagger/i }))).toBe(swagger)
  expect(screen.queryByRole('link', { name: /usuarios/i })).not.toBeInTheDocument()
})
test('cargando identidad no muestra acciones protegidas de una identidad anterior', () => {
  show({ user: { username: 'anterior', rol: 'ADMIN' }, status: 'loading', busy: true })
  expect(screen.getByRole('status')).toHaveTextContent(/validando/i)
  expect(screen.queryByRole('link', { name: /carrito|swagger|órdenes|anterior/i })).not.toBeInTheDocument()
})
