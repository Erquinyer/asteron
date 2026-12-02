import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getEquiposTurno } from '../../api/programacion.service'
import IniciarActividadModal from './IniciarActividadModal'

vi.mock('../../api/programacion.service', () => ({ getEquiposTurno: vi.fn() }))

const actividad = { id_programacion: 50, fase_nombre: 'Corte', item_producto: 'Exhibidor Bosch' }
const equipo = (id, nombre, o = {}) => ({ id_maquina: id, codigo: `TZ-0${id}`, nombre, ubicacion: 'Planta 1', disponible: true, motivo: null, ...o })
const respuesta = (o = {}) => ({ data: {
  requerido: true, categoria: 'maquinaria_pesada', sugerido: null,
  equipos: [
    equipo(1, 'Tronzadora'),
    equipo(2, 'Cizalla', { disponible: false, motivo: 'En uso en otra actividad' }),
  ],
  ...o,
} })

beforeEach(() => vi.resetAllMocks())

describe('IniciarActividadModal', () => {
  it('debe preguntar qué herramienta usar y no dejar iniciar sin elegir una', async () => {
    // Arrange
    getEquiposTurno.mockResolvedValueOnce(respuesta())

    // Act
    render(<IniciarActividadModal item={actividad} onConfirmar={vi.fn()} onClose={vi.fn()} />)

    // Assert
    expect(screen.getByRole('dialog', { name: '¿Qué herramienta vas a usar?' })).toBeInTheDocument()
    expect(await screen.findByRole('radio', { name: /Tronzadora/ })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Iniciar actividad' })).toBeDisabled()
    expect(getEquiposTurno).toHaveBeenCalledWith(50)
  })

  it('debe deshabilitar los equipos que no se pueden usar y mostrar el motivo', async () => {
    getEquiposTurno.mockResolvedValueOnce(respuesta())

    render(<IniciarActividadModal item={actividad} onConfirmar={vi.fn()} onClose={vi.fn()} />)

    const cizalla = await screen.findByRole('radio', { name: /Cizalla/ })
    expect(cizalla).toBeDisabled()
    expect(screen.getByText('En uso en otra actividad')).toBeInTheDocument()
  })

  it('debe iniciar con el equipo elegido y cerrar', async () => {
    // Arrange
    getEquiposTurno.mockResolvedValueOnce(respuesta())
    const onConfirmar = vi.fn().mockResolvedValue(true)
    const onClose = vi.fn()
    render(<IniciarActividadModal item={actividad} onConfirmar={onConfirmar} onClose={onClose} />)

    // Act
    await userEvent.click(await screen.findByRole('radio', { name: /Tronzadora/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar actividad' }))

    // Assert
    expect(onConfirmar).toHaveBeenCalledWith(actividad, 1)
    expect(onClose).toHaveBeenCalled()
  })

  it('debe traer marcado el equipo que sugirió la coordinación', async () => {
    getEquiposTurno.mockResolvedValueOnce(respuesta({ sugerido: 1 }))

    render(<IniciarActividadModal item={actividad} onConfirmar={vi.fn()} onClose={vi.fn()} />)

    expect(await screen.findByRole('radio', { name: /Tronzadora.*Sugerido/ })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Iniciar actividad' })).toBeEnabled()
  })

  it('debe avisar cuando no hay ningún equipo disponible del tipo que exige la fase', async () => {
    getEquiposTurno.mockResolvedValueOnce(respuesta({ equipos: [equipo(2, 'Cizalla', { disponible: false, motivo: 'Está en mantenimiento' })] }))

    render(<IniciarActividadModal item={actividad} onConfirmar={vi.fn()} onClose={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('No hay equipos disponibles')
    expect(screen.getByRole('button', { name: 'Iniciar actividad' })).toBeDisabled()
  })

  it('debe permitir "Sin equipo" cuando la fase no lo exige', async () => {
    getEquiposTurno.mockResolvedValueOnce(respuesta({ requerido: false, categoria: null }))
    const onConfirmar = vi.fn().mockResolvedValue(true)

    render(<IniciarActividadModal item={actividad} onConfirmar={onConfirmar} onClose={vi.fn()} />)
    await userEvent.click(await screen.findByRole('radio', { name: /Sin equipo/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar actividad' }))

    expect(onConfirmar).toHaveBeenCalledWith(actividad, null)
  })

  it('no debe cerrar si el servidor rechaza el inicio (por ejemplo, otro tomó el equipo)', async () => {
    getEquiposTurno.mockResolvedValueOnce(respuesta({ sugerido: 1 }))
    const onClose = vi.fn()

    render(<IniciarActividadModal item={actividad} onConfirmar={vi.fn().mockResolvedValue(false)} onClose={onClose} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Iniciar actividad' }))

    expect(onClose).not.toHaveBeenCalled()
  })
})
