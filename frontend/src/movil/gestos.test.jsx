import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import HojaInferior from './componentes/HojaInferior'
import { UMBRAL_ACTUALIZAR, useDeslizarParaActualizar } from './deslizar'

function ConHoja({ onClose }) {
  const [abierta, setAbierta] = useState(true)
  return abierta
    ? <HojaInferior titulo="Prueba" onClose={() => { onClose(); setAbierta(false) }}><p>Contenido</p></HojaInferior>
    : <p>Cerrada</p>
}

describe('Gesto de regresar en las hojas', () => {
  it('regresar (popstate) cierra la hoja en vez de cambiar de pantalla', async () => {
    const onClose = vi.fn()
    const antes = window.history.length
    render(<ConHoja onClose={onClose} />)
    expect(window.history.length).toBe(antes + 1)

    act(() => { window.history.back() })

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
    expect(screen.getByText('Cerrada')).toBeInTheDocument()
  })

  it('cerrar con la X quita la entrada que agregó al historial', async () => {
    const onClose = vi.fn()
    render(<ConHoja onClose={onClose} />)
    const marca = window.history.state?.hoja
    expect(marca).toMatch(/^hoja-/)

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))

    expect(onClose).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(window.history.state?.hoja).not.toBe(marca))
  })
})

function Lista({ actualizar }) {
  const ref = useRef(null)
  const { distancia, actualizando } = useDeslizarParaActualizar(ref, actualizar)
  return (
    <div ref={ref} data-testid="lista">
      <p>{actualizando ? 'Actualizando' : `distancia ${Math.round(distancia)}`}</p>
    </div>
  )
}

const deslizar = (el, hasta) => {
  fireEvent.touchStart(el, { touches: [{ clientY: 100 }] })
  fireEvent.touchMove(el, { touches: [{ clientY: 100 + hasta }] })
  fireEvent.touchEnd(el)
}

describe('Bajar para actualizar', () => {
  it('recarga al arrastrar lo suficiente desde arriba', async () => {
    const actualizar = vi.fn().mockResolvedValue()
    render(<Lista actualizar={actualizar} />)

    await act(async () => deslizar(screen.getByTestId('lista'), UMBRAL_ACTUALIZAR * 2 + 10))

    expect(actualizar).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByText('distancia 0')).toBeInTheDocument())
  })

  it('no recarga con un arrastre corto', async () => {
    const actualizar = vi.fn().mockResolvedValue()
    render(<Lista actualizar={actualizar} />)

    await act(async () => deslizar(screen.getByTestId('lista'), 40))

    expect(actualizar).not.toHaveBeenCalled()
  })
})
