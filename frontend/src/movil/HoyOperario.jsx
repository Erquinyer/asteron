import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ChevronDown, ClipboardCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { useFetch } from '../hooks/useFetch'
import { getProgramacion, updateAvanceTurno, updateEstadoTurno } from '../api/programacion.service'
import { subirEvidencia } from '../api/evidencias.service'
import { preguntaEquipo } from '../components/programacion/useSeleccionHerramientas'
import Spinner from '../components/ui/Spinner'
import { getUser } from '../utils/auth'
import { problemaFoto } from '../utils/fotos'
import { fechaLarga, hoyLocal, isoDia } from './formato'
import TarjetaEnCurso from './componentes/TarjetaEnCurso'
import TarjetaProgramada from './componentes/TarjetaProgramada'
import SelectorHerramientas from './componentes/SelectorHerramientas'
import CompletarActividad from './componentes/CompletarActividad'
import { useActualizarAlDeslizar } from './deslizar'

const mensaje = (err, porDefecto) => err.response?.data?.message || porDefecto

// Pantalla principal del operario (entrega 3 de la fase 1, diseño de referencia 02).
// El servidor ya entrega solo sus actividades (SC-03): la en curso va fija arriba,
// luego las programadas de hoy y, plegadas, las de otros días. Iniciar, avance,
// foto y completar usan los mismos endpoints y reglas que la web.
export default function HoyOperario() {
  const { enLinea, recargarAlertas } = useOutletContext()
  const { data, loading, error, refresh } = useFetch(() => getProgramacion({ pendientes: 1 }), [], { intervalMs: 60000 })
  const [iniciando,   setIniciando]   = useState(null)
  const [completando, setCompletando] = useState(null)
  const [verOtrosDias, setVerOtrosDias] = useState(false)
  useActualizarAlDeslizar(useCallback(() => Promise.all([refresh(), recargarAlertas?.()]), [refresh, recargarAlertas]))

  // Al volver a la app (o a la pestaña) se recarga: pudieron programarle algo
  useEffect(() => {
    const alVolver = () => { if (document.visibilityState === 'visible') refresh() }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [refresh])

  const hoy = hoyLocal()
  const lista = data || []
  const enCurso = lista.filter(a => a.estado === 'en_proceso')
  const programadas = lista.filter(a => a.estado === 'programado')
  const deHoy = programadas.filter(a => isoDia(a.fecha) === hoy)
  const otrosDias = programadas.filter(a => isoDia(a.fecha) !== hoy)
    .sort((a, b) => isoDia(a.fecha).localeCompare(isoDia(b.fecha)))

  const iniciarCon = async (item, id_maquinas) => {
    try {
      await updateEstadoTurno(item.id_programacion,
        id_maquinas === undefined ? { estado: 'en_proceso' } : { estado: 'en_proceso', id_maquinas })
      toast.success('Actividad iniciada')
      refresh()
      return true
    } catch (err) {
      toast.error(mensaje(err, 'No se pudo iniciar la actividad'))
      return false
    }
  }
  const iniciar = (item) => (preguntaEquipo(item) ? setIniciando(item) : iniciarCon(item))

  const guardarAvance = async (item, porcentaje) => {
    try {
      await updateAvanceTurno(item.id_programacion, porcentaje)
      toast.success('Avance guardado')
      refresh()
    } catch (err) {
      toast.error(mensaje(err, 'No se pudo guardar el avance'))
    }
  }

  const subirFoto = (item, foto, descripcion = '') =>
    subirEvidencia({ foto, id_proyecto: item.id_proyecto, id_programacion: item.id_programacion, descripcion })

  const tomarFoto = async (item, foto) => {
    const problema = problemaFoto(foto)
    if (problema) { toast.error(problema); return }
    try {
      await subirFoto(item, foto)
      toast.success('Foto guardada')
    } catch (err) {
      toast.error(mensaje(err, 'No se pudo subir la foto'))
    }
  }

  // Primero se completa (eso es lo que no puede fallar en silencio); luego las
  // fotos. Si una foto falla, la actividad ya quedó completada y se avisa.
  const completar = async (item, fotos, descripcion) => {
    try {
      await updateEstadoTurno(item.id_programacion, { estado: 'completado' })
    } catch (err) {
      toast.error(mensaje(err, 'No se pudo completar la actividad'))
      return false
    }
    let fallidas = 0
    for (const foto of fotos) {
      try { await subirFoto(item, foto, descripcion) } catch { fallidas++ }
    }
    if (fallidas) toast.error(`La actividad se completó, pero ${fallidas === 1 ? 'una foto no se subió' : `${fallidas} fotos no se subieron`}`)
    else toast.success('Actividad completada')
    refresh()
    recargarAlertas?.()
    return true
  }

  const nombre = getUser()?.nombre?.split(' ')[0]

  return (
    <div>
      <h1 className="text-[28px] font-semibold text-ink">Hola{nombre ? `, ${nombre}` : ''}</h1>
      <p className="text-[15px] text-muted mb-5">{fechaLarga()}</p>

      {loading && <div className="py-16 flex justify-center"><Spinner /></div>}
      {error && <p role="alert" className="text-[15px] text-error">{error}</p>}

      {!loading && !error && (
        <div className="space-y-6">
          {enCurso.map(item => (
            <TarjetaEnCurso key={item.id_programacion} item={item} enLinea={enLinea}
              onGuardarAvance={guardarAvance} onFoto={tomarFoto} onCompletar={setCompletando} />
          ))}

          <section aria-label={`Programadas para hoy (${deHoy.length})`}>
            <h2 className="text-[20px] font-semibold text-ink mb-3">Programadas para hoy ({deHoy.length})</h2>
            {deHoy.length === 0 ? (
              <div className="flex items-center gap-3 rounded-card border border-dashed border-border p-4 text-[15px] text-muted">
                <ClipboardCheck size={22} className="text-success shrink-0" aria-hidden="true" />
                {enCurso.length ? 'No tienes más actividades programadas para hoy.' : 'No tienes actividades programadas para hoy.'}
              </div>
            ) : (
              <ul className="space-y-3">
                {deHoy.map(item => (
                  <TarjetaProgramada key={item.id_programacion} item={item} hoy={hoy} enLinea={enLinea} onIniciar={iniciar} />
                ))}
              </ul>
            )}
          </section>

          {otrosDias.length > 0 && (
            <section>
              <button type="button" onClick={() => setVerOtrosDias(v => !v)} aria-expanded={verOtrosDias}
                className="w-full min-h-14 rounded-card border border-border bg-surface px-4 flex items-center justify-between
                  text-[17px] font-semibold text-ink">
                Pendientes de otros días ({otrosDias.length})
                <ChevronDown size={20} aria-hidden="true" className={`transition-transform ${verOtrosDias ? 'rotate-180' : ''}`} />
              </button>
              {verOtrosDias && (
                <ul className="space-y-3 mt-3">
                  {otrosDias.map(item => (
                    <TarjetaProgramada key={item.id_programacion} item={item} hoy={hoy} enLinea={enLinea} onIniciar={iniciar} />
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}

      {iniciando && <SelectorHerramientas item={iniciando} onConfirmar={iniciarCon} onClose={() => setIniciando(null)} />}
      {completando && <CompletarActividad item={completando} onConfirmar={completar} onClose={() => setCompletando(null)} />}
    </div>
  )
}
