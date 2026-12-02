import { ClipboardList } from 'lucide-react'
import { getUser } from '../utils/auth'

// Lugar de la pantalla "Hoy" mientras se construye (entrega 3 de la fase 1).
// La app nativa no muestra esta interfaz hasta entonces (INTERFAZ_MOVIL_ACTIVA).
export default function HoyProximamente() {
  const nombre = getUser()?.nombre?.split(' ')[0]
  return (
    <div>
      <h1 className="text-[28px] font-semibold text-ink">Hola{nombre ? `, ${nombre}` : ''}</h1>
      <div className="flex flex-col items-center text-center gap-3 py-16">
        <ClipboardList size={44} className="text-primary" aria-hidden="true" />
        <p className="text-[18px] font-semibold text-ink">Tus actividades llegan en la próxima entrega</p>
        <p className="text-[15px] text-muted max-w-xs">
          Mientras tanto, inícialas y complétalas desde Programación en la versión web.
        </p>
      </div>
    </div>
  )
}
