import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, test } from 'vitest'
import AppNavbar from './AppNavbar'
import { AuthProvider } from '../context/AuthProvider'
import { CartProvider } from '../context/CartProvider'

test('muestra los enlaces principales de navegacion', () => {
    render(
        <MemoryRouter>
            <AuthProvider>
                <CartProvider>
                    <AppNavbar />
                </CartProvider>
            </AuthProvider>
        </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /huerto hogar/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /inicio/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /catalogo/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /carrito\s*0/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /login/i })).toBeInTheDocument()
})