import { Capacitor } from '@capacitor/core'

// Interfaz móvil (docs/proyecto/app-movil-analisis.md). Dentro de la app nativa
// (Capacitor), cada rol que ya tiene su interfaz móvil entra a /m; los demás
// siguen viendo la interfaz web. En el navegador, /m se puede abrir para probarla.
export const ROLES_APP_MOVIL = ['Operario']

// Interruptor general: en false, la app nativa vuelve a mostrar la interfaz web a
// todos (por ejemplo, si una versión de la interfaz móvil sale con un problema).
// Se activó en la entrega 3, con la pantalla Hoy del operario.
export const INTERFAZ_MOVIL_ACTIVA = true

export const esAppNativa        = () => Capacitor.isNativePlatform()
export const tieneInterfazMovil = (rol) => ROLES_APP_MOVIL.includes(rol)

export const usaInterfazMovil = (rol, { nativa = esAppNativa(), activa = INTERFAZ_MOVIL_ACTIVA } = {}) =>
  activa && nativa && tieneInterfazMovil(rol)

// A dónde llevar a alguien con sesión, y a qué login mandarlo sin ella
export const rutaInicio = (rol, opciones) => (usaInterfazMovil(rol, opciones) ? '/m/hoy' : '/dashboard')
export const rutaLogin  = (ruta = '') => (ruta.startsWith('/m') ? '/m/login' : '/login')

// "Recordar mi correo": la sesión dura 8 h (un turno); al día siguiente el
// operario solo escribe la contraseña. localStorage puede fallar (modo privado).
const CLAVE_CORREO = 'asteron_correo'
export const correoRecordado = () => {
  try { return localStorage.getItem(CLAVE_CORREO) || '' } catch { return '' }
}
export const recordarCorreo = (correo) => {
  try {
    if (correo) localStorage.setItem(CLAVE_CORREO, correo)
    else localStorage.removeItem(CLAVE_CORREO)
  } catch { /* sin almacenamiento: simplemente no se recuerda */ }
}
