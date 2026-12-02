import pool from '../config/db.js'
import { requireAccion } from './requireModulo.js'

// El líder de planta y la coordinación de producción crean, editan, cancelan y
// eliminan turnos de planta. El operario asignado solo puede iniciar y completar
// SUS actividades (al iniciar elige el equipo que va a usar): requireEstadoTurno,
// y ajustar su avance mientras están en curso (SC-04): requireAvanceTurno.
export const ROLES_PROGRAMACION = [
  'Coordinador de Planta',
  'Coordinador de Producción',
  'Gerente General',
  'Administrador Sistema',
]

// Quien programa ve toda la planta; los demás roles (el operario) solo ven SUS
// actividades en las consultas de lectura de programacion_planta.
export const veTodaLaPlanta = (req) => ROLES_PROGRAMACION.includes(req.user?.rol)

export const requirePlantScheduler = (req, res, next) => {
  if (!ROLES_PROGRAMACION.includes(req.user?.rol)) {
    return res.status(403).json({
      message: 'Solo el líder de planta o la coordinación de producción pueden gestionar la programación',
    })
  }
  next()
}

const SIN_PERMISO_PLANTA = {
  message: 'Solo el líder de planta o la coordinación de producción pueden gestionar la programación',
}
// Transiciones que el operario hace sobre su propia actividad: estado requerido antes
const TRANSICIONES_OPERARIO = { en_proceso: 'programado', completado: 'en_proceso' }

// PATCH /:id/estado. Coordinación: como siempre (cancelar exige "eliminar"; lo
// demás, "editar"). Operario asignado: solo iniciar una actividad programada o
// completar una en curso, y nunca la de otra persona.
export const requireEstadoTurno = async (req, res, next) => {
  const estado = req.body?.estado
  if (ROLES_PROGRAMACION.includes(req.user?.rol)) {
    return requireAccion('programacion', estado === 'cancelado' ? 'eliminar' : 'editar')(req, res, next)
  }
  const estadoPrevio = TRANSICIONES_OPERARIO[estado]
  if (!estadoPrevio) return res.status(403).json(SIN_PERMISO_PLANTA)
  try {
    const [[turno]] = await pool.query(
      'SELECT id_operario, estado FROM programacion_planta WHERE id_programacion = ?', [req.params.id])
    if (!turno) return res.status(404).json({ message: 'Registro no encontrado' })
    if (turno.id_operario !== req.user?.id) {
      return res.status(403).json({ message: 'Solo puedes iniciar o completar tus propias actividades' })
    }
    if (turno.estado !== estadoPrevio) {
      return res.status(409).json({
        message: estado === 'en_proceso' ? 'Solo se puede iniciar una actividad programada'
                                         : 'Solo se puede completar una actividad que ya inició',
      })
    }
    next()
  } catch (err) {
    console.error('[requireEstadoTurno]', err)
    res.status(500).json({ message: 'Error interno del servidor' })
  }
}

// PATCH /:id/avance. Coordinación: con la acción "editar", como siempre. Operario
// asignado: solo el avance de SUS actividades (SC-04). Que la actividad esté en
// curso lo valida el controlador (400), igual para todos.
export const requireAvanceTurno = async (req, res, next) => {
  if (ROLES_PROGRAMACION.includes(req.user?.rol)) {
    return requireAccion('programacion', 'editar')(req, res, next)
  }
  try {
    const [[turno]] = await pool.query(
      'SELECT id_operario FROM programacion_planta WHERE id_programacion = ?', [req.params.id])
    if (!turno) return res.status(404).json({ message: 'Registro no encontrado' })
    if (turno.id_operario !== req.user?.id) {
      return res.status(403).json({ message: 'Solo puedes ajustar el avance de tus propias actividades' })
    }
    next()
  } catch (err) {
    console.error('[requireAvanceTurno]', err)
    res.status(500).json({ message: 'Error interno del servidor' })
  }
}
