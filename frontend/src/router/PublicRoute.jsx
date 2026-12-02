import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { getUser, isAuthenticated } from '../utils/auth'
import { rutaInicio } from '../movil/plataforma'

// Si ya hay sesión activa → redirige a su inicio (no tiene sentido mostrar el login):
// el dashboard, o /m/hoy si entró por el login de la app o usa la interfaz móvil.
// Si no hay sesión → renderiza la ruta pública normalmente
const PublicRoute = () => {
  const { pathname } = useLocation()
  if (!isAuthenticated()) return <Outlet />
  const destino = pathname.startsWith('/m') ? '/m/hoy' : rutaInicio(getUser()?.rol)
  return <Navigate to={destino} replace />
}

export default PublicRoute
