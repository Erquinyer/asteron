import { useEffect, useState } from 'react'

// ¿Hay señal? En algunas zonas de la planta se pierde. En la fase 1 solo se
// avisa; guardar acciones para enviarlas después es la fase 1b
// (docs/proyecto/app-movil-analisis.md, sección 7.2).
export function useEnLinea() {
  const [enLinea, setEnLinea] = useState(() => navigator.onLine)
  useEffect(() => {
    const conectado    = () => setEnLinea(true)
    const desconectado = () => setEnLinea(false)
    window.addEventListener('online', conectado)
    window.addEventListener('offline', desconectado)
    return () => {
      window.removeEventListener('online', conectado)
      window.removeEventListener('offline', desconectado)
    }
  }, [])
  return enLinea
}
