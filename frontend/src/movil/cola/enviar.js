import { updateAvanceTurno, updateEstadoTurno } from '../../api/programacion.service'
import { subirEvidencia } from '../../api/evidencias.service'
import { guardarAccion, listarAcciones, quitarAccion } from './almacen'

// Envío de la cola de acciones guardadas sin conexión (SC-05). Cada acción lleva
// su id_accion: si el servidor ya la recibió (la señal se cayó antes de la
// respuesta), responde "repetida" y no la aplica dos veces.

// UUID v4 con getRandomValues: crypto.randomUUID no existe en todos los WebView
export function nuevoIdAccion() {
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

// Peticiones de la cola: con "cola" para que un 401 no cierre la sesión de golpe
// (axios.js) y la app pueda avisar sin perder lo guardado
const COLA = { cola: true }

function enviarUna(a) {
  const sinc = { id_accion: a.id_accion, hora_dispositivo: a.creada }
  switch (a.tipo) {
    case 'iniciar':
      return updateEstadoTurno(a.id_programacion, {
        estado: 'en_proceso', ...(a.datos.id_maquinas ? { id_maquinas: a.datos.id_maquinas } : {}), ...sinc,
      }, COLA)
    case 'completar':
      return updateEstadoTurno(a.id_programacion, { estado: 'completado', ...sinc }, COLA)
    case 'avance':
      return updateAvanceTurno(a.id_programacion, a.datos.porcentaje_avance, sinc, COLA)
    case 'foto': {
      const { contenido, tipo, nombre, descripcion } = a.datos
      const foto = new File([contenido], nombre, { type: tipo })
      return subirEvidencia({
        foto, id_proyecto: a.id_proyecto, id_programacion: a.id_programacion, descripcion: descripcion || '', ...sinc,
      }, COLA)
    }
    default:
      return Promise.reject(new Error(`Acción desconocida: ${a.tipo}`))
  }
}

// La herramienta elegida ya la tomó otra actividad: se puede elegir otra
const esConflictoDeHerramienta = (a, status, mensaje) =>
  a.tipo === 'iniciar' && status === 409 && /en uso|reservad/i.test(mensaje)

// Envía, en orden, las acciones pendientes del usuario. Si una acción de una
// actividad queda en conflicto, las siguientes de esa misma actividad esperan
// (no se completa lo que no se pudo iniciar). Las fotos no esperan: son evidencia.
// Se detiene sin señal, con la sesión vencida o si el servidor falla.
export async function procesarCola(idUsuario) {
  const resultado = { enviadas: 0, ajustadas: 0, conflictos: 0, detenido: null }
  const bloqueadas = new Set()
  for (const a of await listarAcciones(idUsuario)) {
    if (a.estado === 'conflicto') {
      if (a.tipo !== 'foto') bloqueadas.add(a.id_programacion)
      continue
    }
    if (a.tipo !== 'foto' && bloqueadas.has(a.id_programacion)) continue
    try {
      const { data } = await enviarUna(a)
      await quitarAccion(a.id_accion)
      resultado.enviadas++
      if (data?.sincronizacion?.ajustada) resultado.ajustadas++
    } catch (err) {
      const status = err.response?.status
      if (!status) { resultado.detenido = 'red'; break }
      if (status === 401) { resultado.detenido = 'sesion'; break }
      if (status >= 500) { resultado.detenido = 'servidor'; break }
      const mensaje = err.response.data?.message || 'No se pudo enviar'
      await guardarAccion({
        ...a, estado: 'conflicto',
        error: { mensaje, herramienta: esConflictoDeHerramienta(a, status, mensaje) },
      })
      resultado.conflictos++
      if (a.tipo !== 'foto') bloqueadas.add(a.id_programacion)
    }
  }
  return resultado
}
