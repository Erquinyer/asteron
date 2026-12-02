import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'

export const UMBRAL_ACTUALIZAR = 64 // px que hay que arrastrar para recargar

// "Bajar para actualizar": arrastrar hacia abajo el contenido cuando ya está
// arriba del todo. `actualizar` debe devolver una promesa (useFetch.refresh).
export function useDeslizarParaActualizar(ref, actualizar) {
  const [distancia, setDistancia]     = useState(0)
  const [actualizando, setActualizando] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || !actualizar) return
    let inicio = null
    let recorrido = 0

    const alTocar = (e) => { inicio = el.scrollTop <= 0 ? e.touches[0].clientY : null }
    const alMover = (e) => {
      if (inicio === null) return
      const dy = e.touches[0].clientY - inicio
      if (dy <= 0) { recorrido = 0; setDistancia(0); return }
      e.preventDefault() // el gesto es nuestro: que la página no rebote
      recorrido = Math.min(UMBRAL_ACTUALIZAR * 1.5, dy * 0.5)
      setDistancia(recorrido)
    }
    const alSoltar = async () => {
      if (inicio === null) return
      inicio = null
      const listo = recorrido >= UMBRAL_ACTUALIZAR
      recorrido = 0
      if (!listo) { setDistancia(0); return }
      setActualizando(true)
      setDistancia(UMBRAL_ACTUALIZAR)
      try { await actualizar() } finally {
        setActualizando(false)
        setDistancia(0)
      }
    }

    el.addEventListener('touchstart', alTocar, { passive: true })
    el.addEventListener('touchmove', alMover, { passive: false })
    el.addEventListener('touchend', alSoltar)
    el.addEventListener('touchcancel', alSoltar)
    return () => {
      el.removeEventListener('touchstart', alTocar)
      el.removeEventListener('touchmove', alMover)
      el.removeEventListener('touchend', alSoltar)
      el.removeEventListener('touchcancel', alSoltar)
    }
  }, [ref, actualizar])

  return { distancia, actualizando, listo: distancia >= UMBRAL_ACTUALIZAR }
}

// Cada pantalla le dice al LayoutMovil qué recargar al deslizar
export function useActualizarAlDeslizar(actualizar) {
  const { registrarActualizar } = useOutletContext() || {}
  useEffect(() => {
    if (!registrarActualizar) return
    registrarActualizar(() => actualizar)
    return () => registrarActualizar(null)
  }, [registrarActualizar, actualizar])
}
