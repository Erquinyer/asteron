import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getEquiposTurno } from '../../api/programacion.service'
import IniciarActividadModal from './IniciarActividadModal'

vi.mock('../../api/programacion.service', () => ({ getEquiposTurno: vi.fn() }))

const actividad = { id_programacion: 50, fase_nombre: 'Lijado y preparación', item_producto: 'Exhibidor Bosch' }
const equipo = (id, nombre, codigo, categoria, o = {}) => ({
  id_maquina: id, nombre, codigo, categoria, ubicacion: 'Planta 1', estado: 'activa', disponible: true, motivo: null, ...o,
})
const respuesta = (o = {}) => ({ data: {
  requerido: true, categoria: 'herramienta_electrica', maximo: 10, seleccionados: [],
  equipos: [
    equipo(28, 'Taladro', 'TL-01', 'herramienta_electrica'),
    equipo(29, 'Pulidora angular', 'PU-02', 'herramienta_electrica', { ubicacion: 'Bodega' }),
    equipo(30, 'Esmeril', 'ES-01', 'herramienta_electrica', { disponible: false, motivo: 'En uso en otra actividad' }),
    equipo(1, 'Tronzadora', 'TZ-01', 'maquinaria_pesada'),
  ],
  ...o,
} })

const abrir = async (props = {}, datos = respuesta()) => {
  getEquiposTurno.mockResolvedValueOnce(datos)
  const onConfirmar = props.onConfirmar ?? vi.fn().mockResolvedValue(true)
  const onClose = props.onClose ?? vi.fn()
  render(<IniciarActividadModal item={actividad} onConfirmar={onConfirmar} onClose={onClose} />)
  await screen.findByRole('searchbox', { name: 'Buscar herramienta' })
  return { onConfirmar, onClose }
}
const iniciar = () => screen.getByRole('button', { name: /^Iniciar/ })

beforeEach(() => vi.resetAllMocks())

describe('IniciarActividadModal', () => {
  it('debe abrir filtrado por la categoría de la fase, solo con las disponibles y sin dejar iniciar sin elegir', async () => {
    await abrir()

    expect(screen.getByRole('dialog', { name: '¿Qué herramientas vas a usar?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Herramienta eléctrica/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('checkbox', { name: /Taladro/ })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /Tronzadora/ })).not.toBeInTheDocument() // otra categoría
    expect(screen.queryByRole('checkbox', { name: /Esmeril/ })).not.toBeInTheDocument()     // no disponible
    expect(iniciar()).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Elige al menos una herramienta')
  })

  it('debe buscar por nombre, código o ubicación sin importar tildes ni mayúsculas', async () => {
    await abrir()

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar herramienta' }), 'pu-02')
    expect(screen.getByRole('checkbox', { name: /Pulidora angular/ })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /Taladro/ })).not.toBeInTheDocument()

    await userEvent.clear(screen.getByRole('searchbox', { name: 'Buscar herramienta' }))
    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar herramienta' }), 'BÓDEGA')
    expect(screen.getByRole('checkbox', { name: /Pulidora angular/ })).toBeInTheDocument()
  })

  it('debe permitir varias herramientas, incluso de otra categoría, y enviarlas todas', async () => {
    // Arrange
    const { onConfirmar, onClose } = await abrir()

    // Act — una de la categoría de la fase y otra desde "Todas"
    await userEvent.click(screen.getByRole('checkbox', { name: /Taladro/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Todas' }))
    await userEvent.click(screen.getByRole('checkbox', { name: /Tronzadora/ }))
    await userEvent.click(iniciar())

    // Assert
    expect(onConfirmar).toHaveBeenCalledWith(actividad, [28, 1])
    expect(onClose).toHaveBeenCalled()
  })

  it('debe exigir al menos una de la categoría de la fase', async () => {
    await abrir()

    await userEvent.click(screen.getByRole('button', { name: 'Todas' }))
    await userEvent.click(screen.getByRole('checkbox', { name: /Tronzadora/ }))

    expect(screen.getByRole('status')).toHaveTextContent('al menos una de Herramienta eléctrica')
    expect(iniciar()).toBeDisabled()
  })

  it('debe mostrar las no disponibles, deshabilitadas y con su motivo, solo si se pide', async () => {
    await abrir()

    await userEvent.click(screen.getByRole('checkbox', { name: 'Mostrar también las no disponibles' }))

    expect(screen.getByRole('checkbox', { name: /Esmeril/ })).toBeDisabled()
    expect(screen.getByText('En uso en otra actividad')).toBeInTheDocument()
  })

  it('debe quitar una herramienta elegida desde el resumen', async () => {
    await abrir()
    await userEvent.click(screen.getByRole('checkbox', { name: /Taladro/ }))

    await userEvent.click(screen.getByRole('button', { name: 'Quitar Taladro' }))

    expect(screen.getByRole('checkbox', { name: /Taladro/ })).not.toBeChecked()
    expect(iniciar()).toBeDisabled()
  })

  it('debe permitir iniciar sin herramienta cuando la fase no la exige', async () => {
    const { onConfirmar } = await abrir({}, respuesta({ requerido: false, categoria: null }))

    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sin herramienta' }))

    expect(onConfirmar).toHaveBeenCalledWith(actividad, [])
  })

  it('no debe cerrar si el servidor rechaza el inicio (por ejemplo, otro tomó la herramienta)', async () => {
    const { onClose } = await abrir({ onConfirmar: vi.fn().mockResolvedValue(false) })
    await userEvent.click(screen.getByRole('checkbox', { name: /Taladro/ }))

    await userEvent.click(iniciar())

    expect(onClose).not.toHaveBeenCalled()
    expect(within(screen.getByRole('group', { name: 'Filtrar por categoría' })).getAllByRole('button')).toHaveLength(4)
  })
})
