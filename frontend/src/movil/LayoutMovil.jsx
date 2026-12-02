import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Bell, ClipboardList, Monitor, User, WifiOff } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { getNotificaciones } from '../api/notificaciones.service'
import { getUser, logout } from '../utils/auth'
import PoliticaDatosModal from '../components/PoliticaDatosModal'
import { tieneInterfazMovil } from './plataforma'
import { useEnLinea } from './useEnLinea'
import { botonPrincipal, botonSecundario } from './estilos'

const PESTANAS = [
  { a: '/m/hoy',     texto: 'Hoy',     Icono: ClipboardList },
  { a: '/m/alertas', texto: 'Alertas', Icono: Bell },
  { a: '/m/perfil',  texto: 'Perfil',  Icono: User },
]

// Roles que no usan la app (comercial, administrativo…) o cuya interfaz móvil
// llega en la fase 2 (coordinación): se les indica la versión web (sección 4.4).
function SoloWeb() {
  const navigate = useNavigate()
  const salir = () => { logout(); navigate('/m/login', { replace: true }) }
  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center gap-4 px-6 text-center">
      <Monitor size={44} className="text-primary" aria-hidden="true" />
      <h1 className="text-[22px] font-semibold text-ink">Tu trabajo se hace en la versión web</h1>
      <p className="text-[16px] text-muted max-w-xs">
        La app móvil es para el trabajo en planta. Tus módulos están en la versión completa de Asteron.
      </p>
      <div className="w-full max-w-xs space-y-3 mt-2">
        <button type="button" onClick={() => navigate('/dashboard')} className={botonPrincipal}>
          Ir a la versión web
        </button>
        <button type="button" onClick={salir} className={botonSecundario}>Cerrar sesión</button>
      </div>
    </div>
  )
}

// Estructura de la interfaz móvil: contenido arriba y pestañas abajo, al alcance
// del pulgar. Las alertas se cargan aquí para el contador de la pestaña y se
// comparten con la pantalla Alertas (useOutletContext).
export default function LayoutMovil() {
  const user = getUser()
  const enLinea = useEnLinea()
  const [politicaPendiente, setPoliticaPendiente] = useState(!!user?.politica_pendiente)
  const { data, refresh: recargarAlertas } = useFetch(getNotificaciones, [], { intervalMs: 60000 })
  const alertas = data?.items || []

  if (!tieneInterfazMovil(user?.rol)) return <SoloWeb />

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {!enLinea && (
        <div role="status"
          className="sticky top-0 z-20 flex items-center justify-center gap-2 bg-warning text-white
            text-[14px] font-semibold px-4 py-2 pt-[calc(0.5rem+env(safe-area-inset-top))]">
          <WifiOff size={16} aria-hidden="true" /> Sin conexión
        </div>
      )}

      <main className="flex-1 px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-28">
        <Outlet context={{ alertas, recargarAlertas, enLinea }} />
      </main>

      <nav aria-label="Navegación principal"
        className="fixed bottom-0 inset-x-0 z-10 bg-surface border-t border-border grid grid-cols-3
          pb-[env(safe-area-inset-bottom)]">
        {PESTANAS.map((pestana) => {
          const { a, texto } = pestana
          const Icono = pestana.Icono
          return (
          <NavLink key={a} to={a}
            className={({ isActive }) => `relative h-16 flex flex-col items-center justify-center gap-1
              text-[12px] font-medium ${isActive ? 'text-primary' : 'text-muted'}`}>
            <Icono size={22} aria-hidden="true" />
            {texto}
            {a === '/m/alertas' && alertas.length > 0 && (
              <span aria-label={`${alertas.length} sin atender`}
                className="absolute top-2 left-1/2 ml-1.5 min-w-5 h-5 px-1 rounded-full bg-error text-white
                  text-[11px] font-semibold flex items-center justify-center">
                {alertas.length}
              </span>
            )}
          </NavLink>
          )
        })}
      </nav>

      {politicaPendiente && <PoliticaDatosModal onAceptada={() => setPoliticaPendiente(false)} />}
    </div>
  )
}
