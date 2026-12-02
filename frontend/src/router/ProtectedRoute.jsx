import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { isAuthenticated } from '../utils/auth'
import { rutaLogin } from '../movil/plataforma'

// Si hay sesión → renderiza la ruta solicitada (<Outlet />)
// Si no hay sesión → redirige automáticamente al login (el de la app si se venía de /m)
const ProtectedRoute = () => {
  const { pathname } = useLocation()
  return isAuthenticated() ? <Outlet /> : <Navigate to={rutaLogin(pathname)} replace />
}

export default ProtectedRoute
