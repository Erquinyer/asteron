import { useEffect, useState } from 'react'
import { Play, Wrench, X } from 'lucide-react'
import { getEquiposTurno } from '../../api/programacion.service'
import Spinner from '../ui/Spinner'

const CATEGORIA = {
  maquinaria_pesada:     'maquinaria pesada',
  equipo_mig:            'equipo de soldadura MIG',
  herramienta_electrica: 'herramienta eléctrica',
}

// Al iniciar una actividad, el operario elige el equipo que va a usar. La lista
// sale de GET /programacion/:id/equipos: solo equipos de la categoría de la fase,
// con los que no se pueden usar deshabilitados y su motivo. El servidor vuelve a
// validar al guardar (otra persona pudo tomarlo mientras tanto).
export default function IniciarActividadModal({ item, onConfirmar, onClose }) {
  const [datos,    setDatos]    = useState(null)
  const [error,    setError]    = useState(null)
  const [elegido,  setElegido]  = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let vigente = true
    getEquiposTurno(item.id_programacion)
      .then(({ data }) => {
        if (!vigente) return
        setDatos(data)
        const sugerido = data.equipos.find(e => e.id_maquina === data.sugerido && e.disponible)
        setElegido(sugerido ? String(sugerido.id_maquina) : '')
      })
      .catch(err => { if (vigente) setError(err.response?.data?.message || 'No se pudieron cargar los equipos') })
    return () => { vigente = false }
  }, [item.id_programacion])

  const disponibles = datos?.equipos.filter(e => e.disponible) ?? []
  const faltaElegir = datos?.requerido && !elegido

  const confirmar = async (e) => {
    e.preventDefault()
    if (faltaElegir) return
    setEnviando(true)
    const listo = await onConfirmar(item, elegido ? Number(elegido) : null)
    setEnviando(false)
    if (listo) onClose()
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="¿Qué herramienta vas a usar?" className="fixed inset-0 z-[60] overflow-y-auto
      bg-black/50 backdrop-blur-sm p-4 animate-ov-in"
    >
      <div className="min-h-full flex items-center justify-center">
        <form onSubmit={confirmar} className="bg-surface border border-border rounded-[18px] shadow-modal
          w-full max-w-md my-4 overflow-hidden animate-md-in"
        >
          <div className="flex items-start justify-between gap-3 px-6 py-5 border-b border-border
            bg-gradient-to-b from-primary/5 to-surface"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-primary/10 rounded-[10px] flex items-center justify-center shrink-0">
                <Wrench size={17} className="text-primary" />
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-ink">¿Qué herramienta vas a usar?</h3>
                <p className="text-[12px] text-muted mt-0.5">
                  {item.fase_nombre || 'Actividad'}{item.item_producto ? ` · ${item.item_producto}` : ''}
                  {datos?.categoria && <> · {CATEGORIA[datos.categoria] || datos.categoria}</>}
                </p>
              </div>
            </div>
            <button type="button" aria-label="Cerrar" onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-[8px] bg-surface2 text-faint hover:text-muted"
            >
              <X size={15} />
            </button>
          </div>

          <div className="px-6 py-4 max-h-[55vh] overflow-y-auto">
            {error && <p role="alert" className="text-[13px] text-error">{error}</p>}
            {!datos && !error && <div className="py-8 flex justify-center"><Spinner /></div>}
            {datos && (
              <fieldset>
                <legend className="text-[12px] text-muted mb-3">
                  {datos.requerido
                    ? 'Esta fase necesita un equipo. Elige el que vas a usar:'
                    : 'Esta fase no exige equipo. Si vas a usar uno, elígelo:'}
                </legend>
                {datos.requerido && disponibles.length === 0 && (
                  <p role="alert" className="text-[13px] text-warning bg-warning/10 rounded-[10px] p-3 mb-3">
                    No hay equipos disponibles de este tipo en este momento. Avísale al líder de planta.
                  </p>
                )}
                <div className="space-y-2">
                  {!datos.requerido && (
                    <OpcionEquipo id="" nombre="Sin equipo" detalle="La actividad no usa máquina ni herramienta"
                      elegido={elegido} onElegir={setElegido} />
                  )}
                  {datos.equipos.map(e => (
                    <OpcionEquipo key={e.id_maquina} id={String(e.id_maquina)}
                      nombre={e.nombre} codigo={e.codigo}
                      detalle={e.motivo || e.ubicacion || 'Disponible'}
                      deshabilitado={!e.disponible} sugerido={e.id_maquina === datos.sugerido}
                      elegido={elegido} onElegir={setElegido} />
                  ))}
                </div>
              </fieldset>
            )}
          </div>

          <div className="px-6 py-4 border-t border-border bg-surface2 flex gap-3">
            <button type="button" onClick={onClose}
              className="h-10 px-4 rounded-control border border-border text-[13px] font-medium text-muted hover:bg-hover"
            >
              Cancelar
            </button>
            <button type="submit" disabled={!datos || faltaElegir || enviando}
              className="flex-1 h-10 flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover
                disabled:opacity-50 text-white rounded-control text-[13px] font-semibold shadow-btn transition-colors"
            >
              <Play size={14} /> {enviando ? 'Iniciando…' : 'Iniciar actividad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function OpcionEquipo({ id, nombre, codigo, detalle, deshabilitado = false, sugerido = false, elegido, onElegir }) {
  const marcado = elegido === id
  return (
    <label className={`flex items-center gap-3 px-3 py-2.5 rounded-[10px] border transition-colors
      ${deshabilitado ? 'opacity-50 cursor-not-allowed border-border'
        : marcado ? 'border-primary bg-primary/5 cursor-pointer' : 'border-border hover:bg-hover cursor-pointer'}`}
    >
      <input type="radio" name="equipo" value={id} checked={marcado} disabled={deshabilitado}
        onChange={() => onElegir(id)} className="accent-[var(--color-primary,#2563eb)]" />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium text-ink truncate">
          {codigo ? `[${codigo}] ` : ''}{nombre}
          {sugerido && <span className="ml-2 text-[10.5px] font-semibold text-primary">Sugerido</span>}
        </span>
        <span className="block text-[11.5px] text-faint truncate">{detalle}</span>
      </span>
    </label>
  )
}
