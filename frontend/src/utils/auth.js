const KEY = 'asteron_auth'

export const login           = (user) => localStorage.setItem(KEY, JSON.stringify(user))
export const logout          = () => localStorage.removeItem(KEY)
export const getUser         = () => JSON.parse(localStorage.getItem(KEY) || 'null')
export const isAuthenticated = () => !!localStorage.getItem(KEY)

// Verifica si el usuario tiene permiso para ejecutar una acción en un módulo.
// Ej: canDo('programacion', 'crear'), canDo('proyectos', 'eliminar')
export const canDo = (modulo, accion) =>
  getUser()?.acciones?.[modulo]?.includes(accion) ?? false

// El líder de planta y la coordinación de producción gestionan los turnos de
// planta — debe reflejar exactamente la misma lista que requirePlantScheduler.js
// en el backend. El operario solo inicia (eligiendo el equipo) y completa los
// suyos: ver puedeOperar() en Programacion.jsx y requireEstadoTurno en el backend.
const ROLES_PROGRAMACION = [
  'Coordinador de Planta',
  'Coordinador de Producción',
  'Gerente General',
  'Administrador Sistema',
]
export const canManagePlanta = () => ROLES_PROGRAMACION.includes(getUser()?.rol)
