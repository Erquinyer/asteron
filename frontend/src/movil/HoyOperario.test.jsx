import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getEquiposTurno, getProgramacion, updateAvanceTurno, updateEstadoTurno } from '../api/programacion.service'
import { subirEvidencia } from '../api/evidencias.service'
import { login } from '../utils/auth'
import { hoyLocal } from './formato'
import HoyOperario from './HoyOperario'

vi.mock('../api/programacion.service', () => ({
  getProgramacion: vi.fn(), getEquiposTurno: vi.fn(), updateEstadoTurno: vi.fn(), updateAvanceTurno: vi.fn(),
}))
vi.mock('../api/evidencias.service', () => ({ subirEvidencia: vi.fn() }))

const hoy = hoyLocal()
const ayer = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return hoyLocal(d) })()
const haceMinutos = (min) => new Date(Date.now() - min * 60000).toISOString()

const actividad = (o) => ({
  id_programacion: 1, id_proyecto: 7, fecha: `${hoy}T00:00:00.000Z`, estado: 'programado', proyecto: 'Góndola refrigerada',
  item_producto: 'Módulo base', fase_nombre: 'Corte', id_fase_proyecto: 70, categoria_equipo: 'maquinaria_pesada',
  tiempo_estimado: 90, porcentaje_avance: 0, equipos: null, ...o,
})
const enCurso = actividad({
  id_programacion: 2, estado: 'en_proceso', fase_nombre: 'Soldadura MIG', proyecto: 'Exhibidor de bebidas',
  categoria_equipo: 'equipo_mig', tiempo_estimado: 120, hora_inicio: haceMinutos(84), porcentaje_avance: 60,
  equipos: [{ id_maquina: 22, nombre: 'Soldadora MIG 02' }],
})
const control = actividad({ id_programacion: 3, fase_nombre: 'Control de calidad', categoria_equipo: null })
const atrasada = actividad({ id_programacion: 4, fecha: `${ayer}T00:00:00.000Z`, fase_nombre: 'Ensamble final' })

const renderHoy = ({ lista = [enCurso, actividad(), control, atrasada], enLinea = true } = {}) => {
  login({ id_usuario: 5, nombre: 'Carlos Ruiz', rol: 'Operario', token: 'abc' })
  getProgramacion.mockResolvedValue({ data: lista })
  const recargarAlertas = vi.fn()
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={['/m/hoy']}>
      <Routes>
        <Route path="/m" element={<Outlet context={{ alertas: [], recargarAlertas, enLinea }} />}>
          <Route path="hoy" element={<HoyOperario />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
  return { user, recargarAlertas }
}

beforeEach(() => vi.resetAllMocks())

describe('HoyOperario', () => {
  it('debe mostrar la actividad en curso arriba, las de hoy y plegadas las de otros días', async () => {
    const { user } = renderHoy()

    const curso = await screen.findByRole('region', { name: 'En curso: Soldadura MIG' })
    expect(within(curso).getByLabelText('Tiempo transcurrido')).toHaveTextContent(/^01:2[45]:\d\d$/)
    expect(within(curso).getByRole('list', { name: 'Herramientas en uso' })).toHaveTextContent('Soldadora MIG 02')
    expect(within(curso).getByRole('slider', { name: 'Avance' })).toHaveValue('60')

    const deHoy = screen.getByRole('region', { name: 'Programadas para hoy (2)' })
    expect(within(deHoy).getAllByRole('listitem')).toHaveLength(2)
    expect(getProgramacion).toHaveBeenCalledWith({ pendientes: 1 })

    expect(screen.queryByText('Ensamble final')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pendientes de otros días (1)' }))
    expect(screen.getByText('Ensamble final')).toBeInTheDocument()
    expect(screen.getByText(/^Atrasada/)).toBeInTheDocument()
  })

  it('debe iniciar sin preguntar herramientas una fase que no las usa', async () => {
    updateEstadoTurno.mockResolvedValueOnce({})
    const { user } = renderHoy()

    await user.click(await screen.findByRole('button', { name: 'Iniciar Control de calidad de Góndola refrigerada' }))

    expect(updateEstadoTurno).toHaveBeenCalledWith(3, { estado: 'en_proceso' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('debe pedir herramientas al iniciar Corte y enviarlas', async () => {
    getEquiposTurno.mockResolvedValueOnce({ data: {
      requerido: true, categoria: 'maquinaria_pesada', maximo: 10, seleccionados: [],
      equipos: [{ id_maquina: 9, nombre: 'Tronzadora 01', codigo: 'MP-001', categoria: 'maquinaria_pesada', disponible: true, motivo: null }],
    } })
    updateEstadoTurno.mockResolvedValueOnce({})
    const { user } = renderHoy()

    await user.click(await screen.findByRole('button', { name: 'Iniciar Corte de Góndola refrigerada' }))
    const hoja = await screen.findByRole('dialog', { name: '¿Qué herramientas vas a usar?' })
    expect(within(hoja).getByRole('button', { name: /Iniciar actividad/ })).toBeDisabled()

    await user.click(await within(hoja).findByRole('checkbox', { name: 'Tronzadora 01' }))
    await user.click(within(hoja).getByRole('button', { name: 'Iniciar actividad (1)' }))

    expect(updateEstadoTurno).toHaveBeenCalledWith(1, { estado: 'en_proceso', id_maquinas: [9] })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('debe guardar el avance de la actividad en curso', async () => {
    updateAvanceTurno.mockResolvedValueOnce({})
    const { user } = renderHoy()

    fireEvent.change(await screen.findByRole('slider', { name: 'Avance' }), { target: { value: '80' } })
    await user.click(screen.getByRole('button', { name: 'Guardar avance' }))

    expect(updateAvanceTurno).toHaveBeenCalledWith(2, 80)
  })

  it('debe subir la foto tomada durante la actividad', async () => {
    subirEvidencia.mockResolvedValueOnce({})
    const { user } = renderHoy()
    const foto = new File(['x'], 'trabajo.jpg', { type: 'image/jpeg' })

    await user.upload(await screen.findByLabelText('Foto de la actividad'), foto)

    expect(subirEvidencia).toHaveBeenCalledWith({ foto, id_proyecto: 7, id_programacion: 2, descripcion: '' })
  })

  it('debe completar con una foto: primero completa y después sube la foto', async () => {
    updateEstadoTurno.mockResolvedValueOnce({})
    subirEvidencia.mockResolvedValueOnce({})
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:vista')
    globalThis.URL.revokeObjectURL = vi.fn()
    const { user, recargarAlertas } = renderHoy()

    await user.click(await screen.findByRole('button', { name: 'Completar' }))
    const hoja = screen.getByRole('dialog', { name: '¿Terminaste Soldadura MIG?' })
    const foto = new File(['x'], 'final.jpg', { type: 'image/jpeg' })
    await user.upload(within(hoja).getByLabelText('Fotos de la galería'), foto)
    expect(within(hoja).getByRole('img', { name: 'Foto 1' })).toBeInTheDocument()
    await user.click(within(hoja).getByRole('button', { name: 'Completar actividad' }))

    expect(updateEstadoTurno).toHaveBeenCalledWith(2, { estado: 'completado' })
    expect(subirEvidencia).toHaveBeenCalledWith({ foto, id_proyecto: 7, id_programacion: 2, descripcion: '' })
    expect(updateEstadoTurno.mock.invocationCallOrder[0]).toBeLessThan(subirEvidencia.mock.invocationCallOrder[0])
    expect(recargarAlertas).toHaveBeenCalled()
  })

  it('no debe subir fotos si completar falla', async () => {
    updateEstadoTurno.mockRejectedValueOnce({ response: { data: { message: 'Solo se puede completar una actividad que ya inició' } } })
    const { user } = renderHoy()

    await user.click(await screen.findByRole('button', { name: 'Completar' }))
    await user.click(screen.getByRole('button', { name: 'Completar actividad' }))

    expect(subirEvidencia).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: '¿Terminaste Soldadura MIG?' })).toBeInTheDocument()
  })

  it('sin conexión no deja iniciar, completar ni tomar fotos', async () => {
    renderHoy({ enLinea: false })

    expect(await screen.findByRole('button', { name: 'Completar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Tomar foto' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Iniciar Corte de Góndola refrigerada' })).toBeDisabled()
  })

  it('debe avisar cuando no hay nada programado para hoy', async () => {
    renderHoy({ lista: [] })
    expect(await screen.findByText('No tienes actividades programadas para hoy.')).toBeInTheDocument()
  })
})
