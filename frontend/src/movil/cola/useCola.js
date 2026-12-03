import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { guardarAccion, listarAcciones, quitarAccion } from './almacen'
import { nuevoIdAccion, procesarCola } from './enviar'

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

// La cola de acciones sin conexión del usuario (SC-05). Vive en LayoutMovil (una
// sola por sesión) y llega a las pantallas por useOutletContext. Envía sola:
// al abrir, al volver la señal, al volver a la app y cada minuto si hay pendientes.
export function useCola({ idUsuario, enLinea }) {
  const [acciones, setAcciones] = useState([])
  const [sesionVencida, setSesionVencida] = useState(false)
  const [sincronizada, setSincronizada] = useState(0) // cambia al terminar un envío con éxito
  const enviando = useRef(false)

  const recargar = useCallback(async () => {
    try { setAcciones(await listarAcciones(idUsuario)) } catch { /* sin IndexedDB: nada guardado */ }
  }, [idUsuario])

  const sincronizar = useCallback(async () => {
    if (enviando.current || !navigator.onLine || !idUsuario) return
    enviando.current = true
    try {
      const r = await procesarCola(idUsuario)
      setSesionVencida(r.detenido === 'sesion')
      if (r.enviadas) {
        toast.success(plural(r.enviadas, 'acción enviada', 'acciones enviadas')
          + (r.ajustadas ? ` · ${plural(r.ajustadas, 'con hora ajustada', 'con hora ajustada')}` : ''))
        setSincronizada(n => n + 1)
      }
      if (r.conflictos) toast.error(plural(r.conflictos, 'acción necesita', 'acciones necesitan') + ' tu atención')
    } finally {
      enviando.current = false
      await recargar()
    }
  }, [idUsuario, recargar])

  // Guarda una acción hecha sin señal. Un nuevo avance reemplaza al anterior
  // pendiente de la misma actividad: solo importa el último valor.
  const encolar = useCallback(async (accion) => {
    const actuales = await listarAcciones(idUsuario)
    if (accion.tipo === 'avance') {
      const previo = actuales.find(a => a.tipo === 'avance' && a.id_programacion === accion.id_programacion && a.estado === 'pendiente')
      if (previo) await quitarAccion(previo.id_accion)
    }
    await guardarAccion({
      id_accion: nuevoIdAccion(), id_usuario: idUsuario, creada: new Date().toISOString(),
      orden: Date.now() + Math.random(), estado: 'pendiente', error: null, ...accion,
    })
    await recargar()
  }, [idUsuario, recargar])

  // Conflicto de herramienta: se eligen otras y se reenvía con la misma hora
  const reintentarConHerramientas = useCallback(async (accion, id_maquinas, equipos) => {
    await guardarAccion({ ...accion, estado: 'pendiente', error: null, datos: { ...accion.datos, id_maquinas, equipos } })
    await recargar()
    await sincronizar()
  }, [recargar, sincronizar])

  // Descartar una acción en conflicto descarta también las siguientes de esa
  // actividad (no se puede completar lo que no se pudo iniciar). Las fotos quedan.
  const descartar = useCallback(async (accion) => {
    for (const a of await listarAcciones(idUsuario)) {
      if (a.id_accion === accion.id_accion
        || (a.id_programacion === accion.id_programacion && a.tipo !== 'foto' && a.orden > accion.orden)) {
        await quitarAccion(a.id_accion)
      }
    }
    await recargar()
    await sincronizar()
  }, [idUsuario, recargar, sincronizar])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde IndexedDB
    recargar().then(sincronizar)
  }, [recargar, sincronizar])

  useEffect(() => { if (enLinea) sincronizar() }, [enLinea, sincronizar])

  useEffect(() => {
    const alVolver = () => { if (document.visibilityState === 'visible') sincronizar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [sincronizar])

  const hayPendientes = acciones.some(a => a.estado === 'pendiente')
  useEffect(() => {
    if (!hayPendientes) return
    const id = setInterval(sincronizar, 60000)
    return () => clearInterval(id)
  }, [hayPendientes, sincronizar])

  // Memorizado: las pantallas lo usan en dependencias de efectos (un objeto nuevo en
  // cada render provocaba un ciclo infinito de actualizaciones)
  return useMemo(() => ({
    acciones, encolar, sincronizar, reintentarConHerramientas, descartar, sesionVencida, sincronizada,
    pendientes: acciones.filter(a => a.estado === 'pendiente'),
    conflictos: acciones.filter(a => a.estado === 'conflicto'),
  }), [acciones, encolar, sincronizar, reintentarConHerramientas, descartar, sesionVencida, sincronizada])
}
