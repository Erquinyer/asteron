import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSincronizaciones } from '../../api/programacion.service'
import RegistroSinConexion, { MarcaSinConexion } from './RegistroSinConexion'

vi.mock('../../api/programacion.service', () => ({ getSincronizaciones: vi.fn() }))

const local = (h, m) => new Date(2026, 11, 2, h, m).toISOString()

beforeEach(() => vi.resetAllMocks())

describe('Marca "Registrada sin conexión" (SC-05)', () => {
  it('no se muestra en una actividad registrada con señal', () => {
    const { container } = render(<MarcaSinConexion item={{ acciones_sin_conexion: 0 }} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('avisa cuántas horas se ajustaron', () => {
    render(<MarcaSinConexion item={{ acciones_sin_conexion: 2, horas_ajustadas: 1 }} />)
    expect(screen.getByLabelText('Registrada sin conexión · 1 hora ajustada')).toBeInTheDocument()
  })

  it('muestra en el detalle la hora del celular, la guardada y el motivo del ajuste', async () => {
    getSincronizaciones.mockResolvedValueOnce({ data: [
      { id_sincronizacion: 1, accion: 'iniciar', hora_dispositivo: local(7, 2), hora_aplicada: local(7, 2), ajustada: false, motivo: null },
      { id_sincronizacion: 2, accion: 'completar', hora_dispositivo: local(23, 59), hora_aplicada: local(9, 30), ajustada: true, motivo: 'Hora del celular en el futuro' },
      { id_sincronizacion: 3, accion: 'avance', hora_dispositivo: local(8, 0), hora_aplicada: local(8, 5), ajustada: false, motivo: null },
    ] })

    render(<RegistroSinConexion item={{ id_programacion: 50, acciones_sin_conexion: 2 }} />)

    const seccion = screen.getByRole('region', { name: 'Registrada sin conexión' })
    const filas = await within(seccion).findAllByRole('row')
    expect(filas).toHaveLength(4) // encabezado + 3
    expect(filas[1]).toHaveTextContent('Inicio07:0207:02Hora del celular')
    expect(filas[2]).toHaveTextContent('Fin23:5909:30Hora del celular en el futuro')
    expect(filas[3]).toHaveTextContent('El avance no usa hora')
    expect(getSincronizaciones).toHaveBeenCalledWith(50)
  })

  it('no consulta nada si la actividad no tiene acciones sin conexión', () => {
    render(<RegistroSinConexion item={{ id_programacion: 50, acciones_sin_conexion: 0 }} />)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(getSincronizaciones).not.toHaveBeenCalled()
  })
})
