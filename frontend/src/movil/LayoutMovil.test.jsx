import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getNotificaciones } from '../api/notificaciones.service'
import { login } from '../utils/auth'
import LayoutMovil from './LayoutMovil'

vi.mock('../api/notificaciones.service', () => ({ getNotificaciones: vi.fn(), atenderNotificacion: vi.fn() }))

const renderLayout = (rol = 'Operario') => {
  login({ id_usuario: 5, nombre: 'Carlos Ruiz', rol, token: 'abc' })
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/m/hoy']}>
      <Routes>
        <Route path="/m" element={<LayoutMovil />}>
          <Route path="hoy" element={<h1>Pantalla Hoy</h1>} />
          <Route path="alertas" element={<h1>Pantalla Alertas</h1>} />
        </Route>
        <Route path="/dashboard" element={<h1>Versión web</h1>} />
        <Route path="/m/login" element={<h1>Login de la app</h1>} />
      </Routes>
    </MemoryRouter>,
  )
  return { user }
}

const enLinea = (valor) => Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => valor })

beforeEach(() => {
  vi.resetAllMocks()
  getNotificaciones.mockResolvedValue({ data: { total: 2, items: [{ id: 'a', tipo: 'warning' }, { id: 'b', tipo: 'error' }] } })
})
afterEach(() => enLinea(true))

describe('LayoutMovil', () => {
  it('debe mostrar las pestañas y el número de alertas sin atender', async () => {
    const { user } = renderLayout()

    const nav = screen.getByRole('navigation', { name: 'Navegación principal' })
    expect(nav).toHaveTextContent('Hoy')
    expect(await screen.findByLabelText('2 sin atender')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: /Alertas/ }))
    expect(screen.getByRole('heading', { name: 'Pantalla Alertas' })).toBeInTheDocument()
  })

  it('debe avisar cuando se pierde la señal y quitar el aviso al volver', async () => {
    enLinea(false)
    renderLayout()
    expect(screen.getByRole('status')).toHaveTextContent('Sin conexión')

    enLinea(true)
    act(() => window.dispatchEvent(new Event('online')))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('debe mandar a la versión web a los roles sin app', async () => {
    const { user } = renderLayout('Ejecutivo Comercial')

    expect(screen.getByRole('heading', { name: 'Tu trabajo se hace en la versión web' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ir a la versión web' }))
    expect(screen.getByRole('heading', { name: 'Versión web' })).toBeInTheDocument()
  })
})
