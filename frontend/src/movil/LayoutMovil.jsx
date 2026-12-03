import { useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowDown, Bell, ClipboardList, CloudUpload, Loader2, Monitor, User, WifiOff } from 'lucide-react'
import { useFetch } from '../hooks/useFetch'
import { getNotificaciones } from '../api/notificaciones.service'
import { getUser, logout } from '../utils/auth'
import PoliticaDatosModal from '../components/PoliticaDatosModal'
import { tieneInterfazMovil } from './plataforma'
import { useEnLinea } from './useEnLinea'
import { useDeslizarParaActualizar } from './deslizar'
import { useCola } from './cola/useCola'
import AccionesPorEnviar from './componentes/AccionesPorEnviar'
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
//
// La pantalla completa es fija y solo el contenido hace scroll: si se movía toda la
// página, el rebote de iOS arrastraba la barra de pestañas. Cada pantalla registra
// qué recargar al "bajar para actualizar" (useActualizarAlDeslizar).
export default function LayoutMovil() {
  const user = getUser()
  const enLinea = useEnLinea()
  const [politicaPendiente, setPoliticaPendiente] = useState(!!user?.politica_pendiente)
  const { data, refresh: recargarAlertas } = useFetch(getNotificaciones, [], { intervalMs: 60000 })
  const alertas = data?.items || []
  const contenido = useRef(null)
  const [actualizar, registrarActualizar] = useState(null)
  const { distancia, actualizando, listo } = useDeslizarParaActualizar(contenido, actualizar)
  // Acciones hechas sin señal (SC-05): una sola cola por sesión
  const cola = useCola({ idUsuario: user?.id_usuario, enLinea })
  const [verAcciones, setVerAcciones] = useState(false)
  const navigate = useNavigate()

  if (!tieneInterfazMovil(user?.rol)) return <SoloWeb />

  // La sesión venció mientras había acciones por enviar: se guardan y se envían al volver a entrar
  const entrarDeNuevo = () => { logout(); navigate('/m/login', { replace: true }) }
  const porEnviar = cola.acciones.length
  const aviso = (texto, clase, Icono, accion) => (
    <div role="status"
      className={`shrink-0 flex items-center justify-center gap-2 text-white text-[14px] font-semibold
        px-4 py-2 pt-[calc(0.5rem+env(safe-area-inset-top))] ${clase}`}>
      <Icono size={16} aria-hidden="true" /> <span>{texto}</span>
      {accion}
    </div>
  )
  const botonVer = porEnviar > 0 && (
    <button type="button" onClick={() => setVerAcciones(true)} className="ml-1 underline underline-offset-2 min-h-8">Ver</button>
  )

  return (
    <div className="fixed inset-0 bg-bg flex flex-col">
      {cola.sesionVencida
        ? aviso(`Tu sesión venció · ${porEnviar} por enviar`, 'bg-error', AlertCircle,
            <button type="button" onClick={entrarDeNuevo} className="ml-1 underline underline-offset-2 min-h-8">Iniciar sesión</button>)
        : !enLinea
          ? aviso(porEnviar ? `Sin conexión · ${porEnviar} ${porEnviar === 1 ? 'acción' : 'acciones'} por enviar` : 'Sin conexión',
              'bg-warning', WifiOff, botonVer)
          : cola.conflictos.length > 0
            ? aviso(`${cola.conflictos.length} ${cola.conflictos.length === 1 ? 'acción necesita' : 'acciones necesitan'} tu atención`,
                'bg-error', AlertCircle, botonVer)
            : porEnviar > 0 && aviso(`Enviando ${porEnviar} ${porEnviar === 1 ? 'acción' : 'acciones'}…`, 'bg-primary', CloudUpload, botonVer)}

      <main ref={contenido}
        className="flex-1 overflow-y-auto overscroll-y-none px-4 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-6">
        {(distancia > 0 || actualizando) && (
          <div role="status" style={{ height: distancia }}
            className="flex items-end justify-center gap-2 pb-2 text-[14px] text-muted overflow-hidden">
            {actualizando ? <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              : <ArrowDown size={18} aria-hidden="true" className={`transition-transform ${listo ? 'rotate-180' : ''}`} />}
            {actualizando ? 'Actualizando…' : listo ? 'Suelta para actualizar' : 'Desliza para actualizar'}
          </div>
        )}
        <Outlet context={{ alertas, recargarAlertas, enLinea, registrarActualizar, cola }} />
      </main>

      <nav aria-label="Navegación principal"
        className="shrink-0 bg-surface border-t border-border grid grid-cols-3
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

      {verAcciones && <AccionesPorEnviar cola={cola} enLinea={enLinea} onClose={() => setVerAcciones(false)} />}
      {politicaPendiente && <PoliticaDatosModal onAceptada={() => setPoliticaPendiente(false)} />}
    </div>
  )
}
