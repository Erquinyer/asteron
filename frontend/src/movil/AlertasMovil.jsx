import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { AlertCircle, AlertTriangle, Check, CheckCircle2, Info } from 'lucide-react'
import toast from 'react-hot-toast'
import { atenderNotificacion } from '../api/notificaciones.service'
import { relativeTime } from '../utils/format'
import { useActualizarAlDeslizar } from './deslizar'
import { botonPrincipal, botonSecundario, etiquetaMono } from './estilos'

// Grupos en el orden en que importan (diseño de referencia 05). Color + ícono +
// palabra: el estado nunca depende solo del color.
const GRUPOS = [
  { tipo: 'error',   titulo: 'Crítica',     Icono: AlertCircle,   caja: 'bg-error/10 border-error/40',     texto: 'text-error' },
  { tipo: 'warning', titulo: 'Advertencia', Icono: AlertTriangle, caja: 'bg-warning/10 border-warning/50', texto: 'text-warning' },
  { tipo: 'info',    titulo: 'Información', Icono: Info,          caja: 'bg-primary/5 border-primary/30',  texto: 'text-primary' },
]

// Las alertas de Programación llevan a "Hoy"; en la app no se abren pantallas web
const destino = (alerta) => (alerta.modulo === 'programacion' ? '/m/hoy' : null)

export default function AlertasMovil() {
  const navigate = useNavigate()
  const { alertas, recargarAlertas } = useOutletContext()
  const [atendiendo, setAtendiendo] = useState(null)
  useActualizarAlDeslizar(recargarAlertas)

  const atender = async (alerta) => {
    setAtendiendo(alerta.id)
    try {
      await atenderNotificacion(alerta.id)
      recargarAlertas()
    } catch {
      toast.error('No se pudo marcar la alerta como atendida')
    } finally {
      setAtendiendo(null)
    }
  }

  return (
    <div>
      <h1 className="text-[28px] font-semibold text-ink">Alertas</h1>
      <p className="text-[15px] text-muted mb-5">
        {alertas.length === 0 ? 'Sin pendientes' : `${alertas.length} por atender`}
      </p>

      {alertas.length === 0 ? (
        <div className="flex flex-col items-center text-center gap-3 py-16">
          <CheckCircle2 size={44} className="text-success" aria-hidden="true" />
          <p className="text-[18px] font-semibold text-ink">Todo en orden</p>
          <p className="text-[15px] text-muted">No tienes alertas pendientes.</p>
        </div>
      ) : GRUPOS.map(({ tipo, titulo, caja, texto, ...grupo }) => {
        const Icono = grupo.Icono
        const delGrupo = alertas.filter(a => (a.tipo || 'info') === tipo)
        if (delGrupo.length === 0) return null
        return (
          <section key={tipo} aria-label={`${titulo} (${delGrupo.length})`} className="mb-6">
            <h2 className="text-[18px] font-semibold text-ink mb-3">{titulo} ({delGrupo.length})</h2>
            <ul className="space-y-3">
              {delGrupo.map(a => (
                <li key={a.id} className={`rounded-card border p-4 ${caja}`}>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${texto}`}>
                      <Icono size={16} aria-hidden="true" /> {titulo}
                    </span>
                    {a.creado_en && <span className={etiquetaMono}>{relativeTime(a.creado_en)}</span>}
                  </div>
                  <p className="text-[17px] font-semibold text-ink">{a.titulo}</p>
                  <p className="text-[15px] text-muted mt-1">{a.mensaje}</p>
                  <div className="mt-4 space-y-2">
                    {destino(a) && (
                      <button type="button" onClick={() => navigate(destino(a))} className={botonPrincipal}>
                        Ver mis actividades
                      </button>
                    )}
                    <button type="button" onClick={() => atender(a)} disabled={atendiendo === a.id}
                      aria-label={`Marcar como atendida: ${a.titulo}`} className={botonSecundario}>
                      <Check size={18} aria-hidden="true" />
                      {atendiendo === a.id ? 'Guardando…' : 'Marcar como atendida'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
