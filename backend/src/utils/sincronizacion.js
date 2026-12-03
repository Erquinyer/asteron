// SC-05 (docs/cambios/sin-conexion.md): acciones que la app móvil guardó sin
// conexión y envía después. Llegan a los mismos endpoints con dos campos opcionales:
//   id_accion        UUID que la app le pone a cada acción (no se aplica dos veces)
//   hora_dispositivo la hora en que el operario tocó el botón (reloj del celular)
// La hora del celular se valida; si no pasa, se usa la de llegada y se anota el
// motivo. Todo queda en sincronizaciones_actividad. Sin estos campos, nada cambia.
import { ErrorApp } from './errores.js'
import { fechaColumnaISO } from './dates.js'

export const TOLERANCIA_FUTURO_MS = 2 * 60 * 1000       // relojes desfasados (decisión 1)
export const ANTIGUEDAD_MAXIMA_MS = 12 * 60 * 60 * 1000 // sección 7.2 del análisis de la app
const TOLERANCIA_REDONDEO_MS = 1000                     // DATETIME sin fracciones de segundo

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Lee y valida el formato de los dos campos. Devuelve null si la petición no los trae.
export function leerSincronizacion(body = {}) {
  const { id_accion, hora_dispositivo } = body
  if (id_accion === undefined && hora_dispositivo === undefined) return null
  if (typeof id_accion !== 'string' || !UUID.test(id_accion)) {
    throw new ErrorApp(400, 'id_accion debe ser un UUID (lo genera la app para cada acción guardada sin conexión)')
  }
  let hora = null
  if (hora_dispositivo !== undefined && hora_dispositivo !== null) {
    hora = new Date(hora_dispositivo)
    if (Number.isNaN(hora.getTime())) throw new ErrorApp(400, 'La hora del dispositivo no es válida')
  }
  return { idAccion: id_accion.toLowerCase(), horaDispositivo: hora }
}

// La acción ya se aplicó (la app la reenvió porque no recibió la respuesta)
export async function accionRegistrada(db, idAccion) {
  const [[fila]] = await db.query(
    `SELECT accion, hora_aplicada, ajustada, motivo, id_evidencia
     FROM sincronizaciones_actividad WHERE id_accion = ?`, [idAccion])
  return fila || null
}

// Hora que se guarda: la del celular si pasa las reglas; si no, la de llegada.
//   tipo:   'iniciar' | 'completar' | 'foto'
//   prog:   { id_programacion, id_operario, fecha, hora_inicio }
// Para 'foto' solo aplican futuro y antigüedad (no cambia las horas de la actividad).
export async function horaAplicable(db, { horaDispositivo, ahora, tipo, prog }) {
  if (!horaDispositivo) return { hora: ahora, ajustada: false, motivo: null }
  const ajustar = (motivo) => ({ hora: ahora, ajustada: true, motivo })
  const h = horaDispositivo

  if (h.getTime() > ahora.getTime() + TOLERANCIA_FUTURO_MS) return ajustar('Hora del celular en el futuro')
  if (ahora.getTime() - h.getTime() > ANTIGUEDAD_MAXIMA_MS) return ajustar('Más de 12 horas sin enviar')
  if (tipo === 'foto') return { hora: h, ajustada: false, motivo: null }

  const inicioDelDia = new Date(`${fechaColumnaISO(prog.fecha)}T00:00:00`)
  if (h < inicioDelDia) return ajustar('Anterior al día programado')
  // MySQL guarda la hora de inicio redondeada al segundo: un fin en ese mismo
  // segundo no es un error. Con más de 1 s antes del inicio, sí.
  let fin = h
  if (tipo === 'completar' && prog.hora_inicio) {
    const inicio = new Date(prog.hora_inicio)
    if (h.getTime() < inicio.getTime() - TOLERANCIA_REDONDEO_MS) return ajustar('Fin anterior al inicio')
    if (h < inicio) fin = inicio
  }

  // Mismo criterio que corregirTiempos: no se cruza con otra actividad del operario
  const desde = tipo === 'completar' && prog.hora_inicio ? new Date(prog.hora_inicio) : h
  const [[cruce]] = await db.query(
    `SELECT 1 FROM programacion_planta
     WHERE id_operario = ? AND id_programacion != ? AND estado != 'cancelado'
       AND hora_inicio IS NOT NULL AND hora_inicio < ? AND COALESCE(hora_fin, ?) > ?
     LIMIT 1`,
    [prog.id_operario, prog.id_programacion, h, ahora, desde])
  if (cruce) return ajustar('Se cruza con otra actividad')

  return { hora: fin, ajustada: false, motivo: null }
}

export async function registrarSincronizacion(db, {
  idAccion, idProgramacion, accion, horaDispositivo, ahora, aplicada, idUsuario, idEvidencia = null,
}) {
  await db.query(
    `INSERT INTO sincronizaciones_actividad
       (id_accion, id_programacion, accion, hora_dispositivo, hora_servidor, hora_aplicada, ajustada, motivo, id_usuario, id_evidencia)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [idAccion, idProgramacion, accion, horaDispositivo, ahora, aplicada.hora, aplicada.ajustada ? 1 : 0,
      aplicada.motivo, idUsuario, idEvidencia])
}

// Lo que se responde a la app sobre la hora aplicada
export const resumenSincronizacion = (aplicada, repetida = false) => ({
  hora_aplicada: aplicada.hora ?? aplicada.hora_aplicada,
  ajustada: Boolean(aplicada.ajustada),
  motivo: aplicada.motivo ?? null,
  ...(repetida ? { repetida: true } : {}),
})
