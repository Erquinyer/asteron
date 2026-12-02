import { useEffect, useMemo, useState } from 'react'
import { Play, Search, Wrench, X } from 'lucide-react'
import { getEquiposTurno } from '../../api/programacion.service'
import Spinner from '../ui/Spinner'

const CATEGORIAS = {
  maquinaria_pesada:     'Maquinaria pesada',
  equipo_mig:            'Soldadura MIG',
  herramienta_electrica: 'Herramienta eléctrica',
}
const TODAS = 'todas'

const normalizar = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

// Al iniciar una actividad, el operario elige las herramientas que va a usar
// (pueden ser varias, SC-02). La lista sale de GET /programacion/:id/equipos; se
// busca por nombre, código o ubicación y se filtra por categoría. Si la fase
// exige una categoría, al menos una de las elegidas debe ser de ella. El servidor
// vuelve a validar al guardar (otra persona pudo tomar un equipo mientras tanto).
export default function IniciarActividadModal({ item, onConfirmar, onClose }) {
  const [datos,       setDatos]       = useState(null)
  const [error,       setError]       = useState(null)
  const [elegidos,    setElegidos]    = useState([])
  const [busqueda,    setBusqueda]    = useState('')
  const [categoria,   setCategoria]   = useState(TODAS)
  const [verTodas,    setVerTodas]    = useState(false)
  const [enviando,    setEnviando]    = useState(false)

  useEffect(() => {
    let vigente = true
    getEquiposTurno(item.id_programacion)
      .then(({ data }) => {
        if (!vigente) return
        setDatos(data)
        setCategoria(data.categoria || TODAS)
        const disponibles = new Set(data.equipos.filter(e => e.disponible).map(e => e.id_maquina))
        setElegidos((data.seleccionados || []).filter(id => disponibles.has(id)))
      })
      .catch(err => { if (vigente) setError(err.response?.data?.message || 'No se pudieron cargar las herramientas') })
    return () => { vigente = false }
  }, [item.id_programacion])

  const porId = useMemo(() => new Map((datos?.equipos || []).map(e => [e.id_maquina, e])), [datos])
  const maximo = datos?.maximo ?? 10

  const visibles = useMemo(() => {
    if (!datos) return []
    const q = normalizar(busqueda.trim())
    return datos.equipos.filter(e =>
      (verTodas || e.disponible || elegidos.includes(e.id_maquina))
      && (categoria === TODAS || e.categoria === categoria)
      && (!q || [e.nombre, e.codigo, e.ubicacion].some(v => normalizar(v).includes(q))))
  }, [datos, busqueda, categoria, verTodas, elegidos])

  const conteoPorCategoria = useMemo(() => {
    const conteo = {}
    for (const e of datos?.equipos || []) if (e.disponible) conteo[e.categoria] = (conteo[e.categoria] || 0) + 1
    return conteo
  }, [datos])

  const alternar = (id) => setElegidos(actual =>
    actual.includes(id) ? actual.filter(x => x !== id) : actual.length >= maximo ? actual : [...actual, id])

  // Qué falta para poder iniciar (null = se puede)
  const falta = !datos ? 'cargando'
    : datos.requerido && elegidos.length === 0 ? 'Elige al menos una herramienta.'
    : datos.categoria && !elegidos.some(id => porId.get(id)?.categoria === datos.categoria)
      && (datos.requerido || elegidos.length > 0)
      ? `Esta fase necesita al menos una de ${CATEGORIAS[datos.categoria] || datos.categoria}.`
    : null

  const confirmar = async (e) => {
    e.preventDefault()
    if (falta) return
    setEnviando(true)
    const listo = await onConfirmar(item, elegidos)
    setEnviando(false)
    if (listo) onClose()
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="¿Qué herramientas vas a usar?" className="fixed inset-0 z-[60] overflow-y-auto
      bg-black/50 backdrop-blur-sm p-4 animate-ov-in"
    >
      <div className="min-h-full flex items-center justify-center">
        <form onSubmit={confirmar} className="bg-surface border border-border rounded-[18px] shadow-modal
          w-full max-w-lg my-4 overflow-hidden animate-md-in flex flex-col max-h-[92vh]"
        >
          <div className="flex items-start justify-between gap-3 px-6 py-5 border-b border-border
            bg-gradient-to-b from-primary/5 to-surface"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 bg-primary/10 rounded-[10px] flex items-center justify-center shrink-0">
                <Wrench size={17} className="text-primary" />
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-ink">¿Qué herramientas vas a usar?</h3>
                <p className="text-[12px] text-muted mt-0.5">
                  {item.fase_nombre || 'Actividad'}{item.item_producto ? ` · ${item.item_producto}` : ''}
                </p>
                {datos && (
                  <p className="text-[11.5px] text-faint mt-0.5">
                    {datos.categoria
                      ? `Necesita al menos una de ${CATEGORIAS[datos.categoria] || datos.categoria}. Puedes elegir varias (máximo ${maximo}).`
                      : datos.requerido ? `Elige al menos una. Puedes elegir varias (máximo ${maximo}).`
                      : 'Esta fase no exige herramienta; elige las que vayas a usar, si usas alguna.'}
                  </p>
                )}
              </div>
            </div>
            <button type="button" aria-label="Cerrar" onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-[8px] bg-surface2 text-faint hover:text-muted shrink-0"
            >
              <X size={15} />
            </button>
          </div>

          {datos && (
            <div className="px-6 pt-4 space-y-3 border-b border-border pb-3">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
                <input type="search" aria-label="Buscar herramienta" value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  placeholder="Buscar por nombre, código o ubicación…"
                  className="w-full h-10 pl-9 pr-3 border border-border rounded-control bg-surface2 text-[13px] text-ink
                    placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
              <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-1.5">
                {[TODAS, ...Object.keys(CATEGORIAS)].map(c => (
                  <button key={c} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)}
                    className={`h-7 px-2.5 rounded-full text-[11.5px] font-medium border transition-colors
                      ${categoria === c ? 'bg-primary text-white border-primary' : 'border-border text-muted hover:bg-hover'}`}
                  >
                    {c === TODAS ? 'Todas' : CATEGORIAS[c]}
                    {c !== TODAS && <span className="ml-1 opacity-75">({conteoPorCategoria[c] || 0})</span>}
                    {c === datos.categoria && <span className="ml-1">★</span>}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-[12px] text-muted cursor-pointer">
                <input type="checkbox" checked={verTodas} onChange={e => setVerTodas(e.target.checked)} />
                Mostrar también las no disponibles
              </label>
              {elegidos.length > 0 && (
                <div aria-label="Herramientas elegidas" className="flex flex-wrap gap-1.5">
                  {elegidos.map(id => (
                    <span key={id} className="inline-flex items-center gap-1 h-7 pl-2.5 pr-1 rounded-full bg-primary/10 text-primary text-[11.5px] font-medium">
                      {porId.get(id)?.nombre}
                      <button type="button" aria-label={`Quitar ${porId.get(id)?.nombre}`} onClick={() => alternar(id)}
                        className="w-5 h-5 rounded-full hover:bg-primary/20 flex items-center justify-center"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="px-6 py-3 overflow-y-auto flex-1 min-h-[140px]">
            {error && <p role="alert" className="text-[13px] text-error">{error}</p>}
            {!datos && !error && <div className="py-8 flex justify-center"><Spinner /></div>}
            {datos && (
              <fieldset>
                <legend className="sr-only">Herramientas</legend>
                {visibles.length === 0 ? (
                  <p className="text-[13px] text-faint text-center py-6">
                    {datos.equipos.some(e => e.disponible)
                      ? 'Ninguna herramienta coincide con la búsqueda o el filtro.'
                      : 'No hay herramientas disponibles en este momento. Avísale al líder de planta.'}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {visibles.map(e => (
                      <OpcionEquipo key={e.id_maquina} equipo={e}
                        elegido={elegidos.includes(e.id_maquina)}
                        bloqueado={!e.disponible || (!elegidos.includes(e.id_maquina) && elegidos.length >= maximo)}
                        onAlternar={() => alternar(e.id_maquina)} />
                    ))}
                  </div>
                )}
              </fieldset>
            )}
          </div>

          <div className="px-6 py-4 border-t border-border bg-surface2">
            {datos && falta && (
              <p role="status" className="text-[12px] text-warning mb-2">{falta}</p>
            )}
            <div className="flex gap-3">
              <button type="button" onClick={onClose}
                className="h-10 px-4 rounded-control border border-border text-[13px] font-medium text-muted hover:bg-hover"
              >
                Cancelar
              </button>
              <button type="submit" disabled={Boolean(falta) || enviando}
                className="flex-1 h-10 flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover
                  disabled:opacity-50 text-white rounded-control text-[13px] font-semibold shadow-btn transition-colors"
              >
                <Play size={14} />
                {enviando ? 'Iniciando…'
                  : elegidos.length === 0 && datos && !datos.requerido ? 'Iniciar sin herramienta'
                  : `Iniciar actividad${elegidos.length ? ` (${elegidos.length})` : ''}`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

function OpcionEquipo({ equipo, elegido, bloqueado, onAlternar }) {
  const detalle = equipo.motivo || [CATEGORIAS[equipo.categoria], equipo.ubicacion].filter(Boolean).join(' · ')
  return (
    <label className={`flex items-center gap-3 px-3 py-2.5 rounded-[10px] border transition-colors
      ${bloqueado && !elegido ? 'opacity-50 cursor-not-allowed border-border'
        : elegido ? 'border-primary bg-primary/5 cursor-pointer' : 'border-border hover:bg-hover cursor-pointer'}`}
    >
      <input type="checkbox" checked={elegido} disabled={bloqueado && !elegido} onChange={onAlternar} />
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-medium text-ink truncate">
          {equipo.codigo ? `[${equipo.codigo}] ` : ''}{equipo.nombre}
        </span>
        <span className="block text-[11.5px] text-faint truncate">{detalle}</span>
      </span>
    </label>
  )
}
