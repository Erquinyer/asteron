// Lo que el operario ve mientras hay acciones sin enviar: la lista del servidor (o
// la última copia guardada) con las acciones pendientes aplicadas encima. Así, al
// iniciar sin señal la tarjeta pasa a "En curso" en el acto (diseño 2b).
export const MAX_FOTOS_PENDIENTES = 10 // decisión 2 de SC-05

export function aplicarPendientes(lista, acciones) {
  const porActividad = new Map()
  for (const a of acciones) {
    if (!porActividad.has(a.id_programacion)) porActividad.set(a.id_programacion, [])
    porActividad.get(a.id_programacion).push(a)
  }

  return lista.flatMap(item => {
    const propias = porActividad.get(item.id_programacion)
    if (!propias) return [item]
    const conflicto = propias.find(a => a.estado === 'conflicto' && a.tipo !== 'foto') || null
    let vista = { ...item, _pendiente: true, _conflicto: conflicto }
    for (const a of propias) {
      if (a.tipo === 'iniciar') {
        vista = { ...vista, estado: 'en_proceso', hora_inicio: a.creada, equipos: a.datos.equipos ?? vista.equipos }
      } else if (a.tipo === 'avance') {
        vista = { ...vista, porcentaje_avance: a.datos.porcentaje_avance }
      } else if (a.tipo === 'completar' && !conflicto) {
        return [] // completada en el celular: ya no está pendiente
      }
    }
    return [vista]
  })
}

export const fotosPendientes = (acciones) => acciones.filter(a => a.tipo === 'foto').length

// Texto para la lista "Acciones por enviar"
const NOMBRES = { iniciar: 'Iniciar', completar: 'Completar', avance: 'Avance', foto: 'Foto' }
export const describirAccion = (a) => {
  const hora = new Date(a.creada)
  const hhmm = `${String(hora.getHours()).padStart(2, '0')}:${String(hora.getMinutes()).padStart(2, '0')}`
  const extra = a.tipo === 'avance' ? ` ${a.datos.porcentaje_avance} %` : ''
  return `${NOMBRES[a.tipo]}${extra} · ${a.resumen?.fase_nombre || 'Actividad'} · ${hhmm}`
}
