import { Capacitor } from '@capacitor/core'

// Interfaz móvil (docs/proyecto/app-movil-analisis.md). Dentro de la app nativa
// (Capacitor), cada rol que ya tiene su interfaz móvil entra a /m; los demás
// siguen viendo la interfaz web. En el navegador, /m se puede abrir para probarla.
export const ROLES_APP_MOVIL = ['Operario']

// Se activa en la entrega 3 (pantalla Hoy del operario). Mientras esté en false,
// la app nativa sigue mostrando la interfaz web: sin Hoy, el operario no tendría
// cómo iniciar sus actividades.
export const INTERFAZ_MOVIL_ACTIVA = false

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
