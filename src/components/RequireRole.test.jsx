import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, test } from 'vitest'
import { AuthContext } from '../context/authContext'
import RequireRole from './RequireRole'

function Screen({ value, children = <p>Dato protegido</p> }) {
  return <MemoryRouter initialEntries={['/privado']}><AuthContext.Provider value={value}><Routes>
    <Route path="/privado" element={<RequireRole allowed={['ADMIN']}>{children}</RequireRole>} />
    <Route path="/login" element={<h1>Login de prueba</h1>} />
  </Routes></AuthContext.Provider></MemoryRouter>
}
test('loading con identidad anterior no muestra contenido restringido ni redirige antes de bootstrap', () => {
  render(<Screen value={{ status: 'loading', busy: true, user: { id: 1, rol: 'ADMIN' } }} />)
  expect(screen.getByRole('status')).toHaveTextContent(/cargando identidad/i)
  expect(screen.queryByText('Dato protegido')).not.toBeInTheDocument()
  expect(screen.queryByRole('heading')).not.toBeInTheDocument()
})
test('error recuperable no se trata como invitado ni filtra el contenido anterior', () => {
  render(<Screen value={{ status: 'error', user: { id: 1, rol: 'ADMIN' } }} />)
  expect(screen.getByText(/pendiente de revalidar/i)).toBeInTheDocument()
  expect(screen.queryByText('Dato protegido')).not.toBeInTheDocument()
  expect(screen.queryByRole('heading')).not.toBeInTheDocument()
})
test('invitado confirmado va a login, rol no autorizado queda denegado', () => {
  const view = render(<Screen value={{ status: 'authenticated', user: { id: 3, rol: 'CLIENTE' } }} />)
  expect(screen.getByRole('alert')).toHaveTextContent('Acceso denegado.')
  view.rerender(<Screen value={{ status: 'anonymous', user: null }} />)
  expect(screen.getByRole('heading', { name: 'Login de prueba' })).toBeInTheDocument()
})
function Snapshot({ owner }) {
  const [initialOwner] = useState(owner)
  return <p>Datos de {initialOwner}</p>
}
test('cambiar de cuenta remonta el hijo incluso sin un render intermedio loading', () => {
  const view = render(<Screen value={{ status: 'authenticated', user: { id: 1, rol: 'ADMIN' } }}><Snapshot owner="anterior" /></Screen>)
  expect(screen.getByText('Datos de anterior')).toBeInTheDocument()
  view.rerender(<Screen value={{ status: 'authenticated', user: { id: 9, rol: 'ADMIN' } }}><Snapshot owner="nueva" /></Screen>)
  expect(screen.getByText('Datos de nueva')).toBeInTheDocument()
  expect(screen.queryByText('Datos de anterior')).not.toBeInTheDocument()
})
