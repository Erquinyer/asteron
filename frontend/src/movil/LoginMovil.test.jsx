import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loginRequest } from '../api/auth.service'
import { getUser } from '../utils/auth'
import { renderWithProviders } from '../test/renderWithProviders'
import { correoRecordado, recordarCorreo } from './plataforma'
import LoginMovil from './LoginMovil'

vi.mock('../api/auth.service', () => ({ loginRequest: vi.fn() }))

const operario = { id_usuario: 5, nombre: 'Carlos Ruiz', rol: 'Operario', token: 'abc' }

const renderLogin = () =>
  renderWithProviders(<LoginMovil />, { route: '/m/login', rutas: { '/m/hoy': <h1>Mis actividades</h1> } })

beforeEach(() => vi.resetAllMocks())

describe('LoginMovil', () => {
  it('debe iniciar sesión, recordar el correo si se marca y llevar a Hoy', async () => {
    loginRequest.mockResolvedValueOnce({ data: { user: operario } })
    const { user } = renderLogin()

    await user.type(screen.getByLabelText('Correo corporativo'), 'soldador1@macromet.com.co')
    await user.type(screen.getByLabelText('Contraseña'), 'operario2026')
    await user.click(screen.getByRole('checkbox', { name: 'Recordar mi correo' }))
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Mis actividades' })).toBeInTheDocument()
    expect(loginRequest).toHaveBeenCalledWith('soldador1@macromet.com.co', 'operario2026')
    expect(getUser()).toMatchObject({ rol: 'Operario' })
    expect(correoRecordado()).toBe('soldador1@macromet.com.co')
  })

  it('debe traer el correo recordado y olvidarlo si se desmarca', async () => {
    recordarCorreo('soldador1@macromet.com.co')
    loginRequest.mockResolvedValueOnce({ data: { user: operario } })
    const { user } = renderLogin()

    expect(screen.getByLabelText('Correo corporativo')).toHaveValue('soldador1@macromet.com.co')
    const recordar = screen.getByRole('checkbox', { name: 'Recordar mi correo' })
    expect(recordar).toBeChecked()

    await user.click(recordar)
    await user.type(screen.getByLabelText('Contraseña'), 'operario2026')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    await screen.findByRole('heading', { name: 'Mis actividades' })
    expect(correoRecordado()).toBe('')
  })

  it('debe validar antes de llamar al servidor y mostrar su error', async () => {
    loginRequest.mockRejectedValueOnce({ response: { data: { message: 'Credenciales inválidas' } } })
    const { user } = renderLogin()

    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Ingresa un correo válido')
    expect(loginRequest).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Correo corporativo'), 'soldador1@macromet.com.co')
    await user.type(screen.getByLabelText('Contraseña'), 'mala')
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales inválidas')
    expect(getUser()).toBeNull()
  })

  it('debe mostrar u ocultar la contraseña', async () => {
    const { user } = renderLogin()
    const clave = screen.getByLabelText('Contraseña')

    expect(clave).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(clave).toHaveAttribute('type', 'text')
  })
})
