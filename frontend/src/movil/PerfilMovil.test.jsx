import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { changePassword } from '../api/perfil.service'
import { getUser, login } from '../utils/auth'
import { DarkModeProvider } from '../context/DarkModeContext'
import PerfilMovil from './PerfilMovil'

vi.mock('../api/perfil.service', () => ({ changePassword: vi.fn() }))

const renderPerfil = () => {
  login({ id_usuario: 5, nombre: 'Carlos Ruiz', correo: 'soldador1@macromet.com.co', rol: 'Operario', token: 'abc' })
  const user = userEvent.setup()
  render(
    <DarkModeProvider>
      <MemoryRouter initialEntries={['/m/perfil']}>
        <Routes>
          <Route path="/m/perfil" element={<PerfilMovil />} />
          <Route path="/m/login" element={<h1>Login de la app</h1>} />
        </Routes>
      </MemoryRouter>
    </DarkModeProvider>,
  )
  return { user }
}

beforeEach(() => vi.resetAllMocks())

describe('PerfilMovil', () => {
  it('debe mostrar los datos del usuario', () => {
    renderPerfil()
    expect(screen.getByText('Carlos Ruiz')).toBeInTheDocument()
    expect(screen.getByText('Operario')).toBeInTheDocument()
    expect(screen.getByText('soldador1@macromet.com.co')).toBeInTheDocument()
  })

  it('debe validar y cambiar la contraseña', async () => {
    changePassword.mockResolvedValueOnce({})
    const { user } = renderPerfil()

    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
    const hoja = screen.getByRole('dialog', { name: 'Cambiar contraseña' })
    await user.type(screen.getByLabelText('Contraseña actual'), 'operario2026')
    await user.type(screen.getByLabelText('Contraseña nueva'), 'nueva2027x')
    await user.type(screen.getByLabelText('Confirmar contraseña nueva'), 'otra2027x')
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))

    expect(screen.getByRole('alert')).toHaveTextContent('no coinciden')
    expect(changePassword).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('Confirmar contraseña nueva'))
    await user.type(screen.getByLabelText('Confirmar contraseña nueva'), 'nueva2027x')
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))

    expect(changePassword).toHaveBeenCalledWith({ actual: 'operario2026', nueva: 'nueva2027x' })
    expect(hoja).not.toBeInTheDocument()
  })

  it('debe cambiar al tema oscuro', async () => {
    const { user } = renderPerfil()
    await user.click(screen.getByRole('switch', { name: 'Tema oscuro' }))
    expect(document.documentElement).toHaveClass('dark')
  })

  it('debe cerrar sesión y volver al login de la app', async () => {
    const { user } = renderPerfil()
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(screen.getByRole('heading', { name: 'Login de la app' })).toBeInTheDocument()
    expect(getUser()).toBeNull()
  })
})
