import axios from 'axios'
import { logout } from '../utils/auth'
import { rutaLogin } from '../movil/plataforma'

// Instancia central de axios.
// Todas las peticiones del sistema pasan por aquí.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
})

// ── Interceptor de REQUEST ──────────────────────────────────────────
// Se ejecuta ANTES de cada petición.
// Añade el token JWT al header Authorization si existe sesión activa.
api.interceptors.request.use((config) => {
  const session = JSON.parse(localStorage.getItem('asteron_auth') || 'null')
  if (session?.token) {
    config.headers.Authorization = `Bearer ${session.token}`
  }
  return config
})

// ── Interceptor de RESPONSE ─────────────────────────────────────────
// Se ejecuta DESPUÉS de cada respuesta.
// Si el servidor devuelve 401 Y hay sesión activa (token expirado) → cierra la sesión.
// Si no hay sesión es porque estamos en el login: dejamos que el catch del componente maneje el error.
// Los envíos de la cola sin conexión (config.cola, SC-05) no cierran la sesión de golpe:
// la app avisa que la sesión venció y conserva lo que falta por enviar.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.cola) {
      const session = JSON.parse(localStorage.getItem('asteron_auth') || 'null')
      if (session?.token) {
        logout()
        window.location.href = rutaLogin(window.location.pathname)
      }
    }
    return Promise.reject(error)
  }
)

export default api
