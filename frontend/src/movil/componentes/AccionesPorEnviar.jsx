import { AlertCircle, Camera, CheckCircle2, Clock, Gauge, Play, RefreshCw } from 'lucide-react'
import HojaInferior from './HojaInferior'
import { describirAccion } from '../cola/vista'
import { botonPrincipal, botonSecundario } from '../estilos'

const ICONOS = { iniciar: Play, completar: CheckCircle2, avance: Gauge, foto: Camera }

// "Acciones por enviar" (diseño de referencia 2b): lo que el operario hizo sin
// señal, en orden, con su estado. Las que quedaron en conflicto se resuelven en la
// tarjeta de la actividad (elegir otra herramienta) o se descartan aquí.
export default function AccionesPorEnviar({ cola, enLinea, onClose }) {
  const { acciones, sincronizar, descartar } = cola
  return (
    <HojaInferior titulo="Acciones por enviar" onClose={onClose}>
      {acciones.length === 0 ? (
        <p className="text-[15px] text-muted mb-4">Todo está enviado.</p>
      ) : (
        <ul className="space-y-2 mb-4">
          {acciones.map(a => {
            const Icono = ICONOS[a.tipo] || Clock
            const conflicto = a.estado === 'conflicto'
            return (
              <li key={a.id_accion}
                className={`rounded-control border px-4 py-3 ${conflicto ? 'border-error/40 bg-error/5' : 'border-border bg-surface2'}`}>
                <div className="flex items-center gap-3">
                  <Icono size={18} className="text-muted shrink-0" aria-hidden="true" />
                  <span className="flex-1 text-[15px] text-ink">{describirAccion(a)}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold
                    ${conflicto ? 'bg-error/15 text-error' : 'bg-warning/15 text-warning'}`}>
                    {conflicto ? <AlertCircle size={13} aria-hidden="true" /> : <Clock size={13} aria-hidden="true" />}
                    {conflicto ? 'No se pudo enviar' : 'En espera'}
                  </span>
                </div>
                {conflicto && (
                  <div className="mt-2 pl-7">
                    <p className="text-[14px] text-error">{a.error?.mensaje}</p>
                    {!a.error?.herramienta && (
                      <button type="button" onClick={() => descartar(a)} aria-label={`Descartar: ${describirAccion(a)}`}
                        className="mt-2 h-11 px-4 rounded-control border border-error/40 text-error text-[14px] font-semibold">
                        Descartar
                      </button>
                    )}
                    {a.error?.herramienta && (
                      <p className="text-[13px] text-muted mt-1">Elige otra herramienta desde la tarjeta de la actividad en Hoy.</p>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <p className="flex items-start gap-2 text-[14px] text-muted mb-4">
        <RefreshCw size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
        Se envían automáticamente cuando vuelve la señal, con la hora en que las hiciste.
      </p>
      <div className="space-y-3">
        {enLinea && acciones.some(a => a.estado === 'pendiente') && (
          <button type="button" onClick={sincronizar} className={botonPrincipal}>Enviar ahora</button>
        )}
        <button type="button" onClick={onClose} className={botonSecundario}>Entendido</button>
      </div>
    </HojaInferior>
  )
}
