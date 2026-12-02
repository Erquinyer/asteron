import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { atenderNotificacion } from '../api/notificaciones.service'
import AlertasMovil from './AlertasMovil'

vi.mock('../api/notificaciones.service', () => ({ atenderNotificacion: vi.fn() }))

const alertas = [
  { id: 'turno-excedido-50', modulo: 'programacion', tipo: 'warning', titulo: 'Tiempo excedido', mensaje: 'Carlos Ruiz · Exhibidor: 25 min sobre lo estimado' },
  { id: 'fase-vencida-7', modulo: 'proyectos', tipo: 'error', titulo: 'Fase vencida', mensaje: 'Corte · Góndola' },
]

const renderAlertas = (lista = alertas) => {
  const recargarAlertas = vi.fn()
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/m/alertas']}>
      <Routes>
        <Route path="/m" element={<Outlet context={{ alertas: lista, recargarAlertas, enLinea: true }} />}>
          <Route path="alertas" element={<AlertasMovil />} />
          <Route path="hoy" element={<h1>Pantalla Hoy</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
  return { user, recargarAlertas }
}

beforeEach(() => vi.resetAllMocks())

describe('AlertasMovil', () => {
  it('debe agrupar por severidad, con la crítica primero', () => {
    renderAlertas()

    const grupos = screen.getAllByRole('region')
    expect(grupos.map(g => g.getAttribute('aria-label'))).toEqual(['Crítica (1)', 'Advertencia (1)'])
    expect(within(grupos[0]).getByText('Fase vencida')).toBeInTheDocument()
  })

  it('debe llevar a Hoy desde una alerta de Programación', async () => {
    const { user } = renderAlertas()

    await user.click(screen.getByRole('button', { name: 'Ver mis actividades' }))
    expect(screen.getByRole('heading', { name: 'Pantalla Hoy' })).toBeInTheDocument()
  })

  it('debe marcar una alerta como atendida y recargar la lista', async () => {
    atenderNotificacion.mockResolvedValueOnce({})
    const { user, recargarAlertas } = renderAlertas()

    await user.click(screen.getByRole('button', { name: 'Marcar como atendida: Tiempo excedido' }))

    expect(atenderNotificacion).toHaveBeenCalledWith('turno-excedido-50')
    expect(recargarAlertas).toHaveBeenCalled()
  })

  it('debe mostrar "Todo en orden" sin alertas', () => {
    renderAlertas([])
    expect(screen.getByText('Todo en orden')).toBeInTheDocument()
  })
})
