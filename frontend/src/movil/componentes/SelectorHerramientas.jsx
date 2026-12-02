import { useState } from 'react'
import { AlertTriangle, Check, Info, Play, Search } from 'lucide-react'
import Spinner from '../../components/ui/Spinner'
import { CATEGORIAS, TODAS, useSeleccionHerramientas } from '../../components/programacion/useSeleccionHerramientas'
import HojaInferior from './HojaInferior'
import { botonPrincipal, campo } from '../estilos'

// "¿Qué herramientas vas a usar?" en el celular (diseño de referencia 03). Misma
// lógica que el modal de la web (useSeleccionHerramientas); cambia la forma:
// hoja desde abajo, filas grandes y botón fijo al alcance del pulgar. Sin señal
// usa la última copia (cargar) y avisa que la disponibilidad no está confirmada.
export default function SelectorHerramientas({ item, cargar, onConfirmar, onClose }) {
  const {
    datos, error, elegidos, alternar, busqueda, setBusqueda, categoria, setCategoria,
    verTodas, setVerTodas, maximo, visibles, falta, porId,
  } = useSeleccionHerramientas(item, cargar)
  const [enviando, setEnviando] = useState(false)

  const confirmar = async () => {
    if (falta) return
    setEnviando(true)
    // Con los nombres: si se guarda sin señal, la tarjeta los muestra antes de enviar
    const equipos = elegidos.map(id => ({ id_maquina: id, nombre: porId.get(id)?.nombre }))
    const listo = await onConfirmar(item, elegidos, equipos)
    setEnviando(false)
    if (listo) onClose()
  }

  return (
    <HojaInferior titulo="¿Qué herramientas vas a usar?" onClose={onClose}>
      <p className="text-[15px] text-muted -mt-3 mb-4">
        {item.fase_nombre || 'Actividad'}{item.proyecto ? ` · ${item.proyecto}` : ''}
      </p>

      {error && <p role="alert" className="text-[15px] text-error">{error}</p>}
      {!datos && !error && <div className="py-10 flex justify-center"><Spinner /></div>}

      {datos && (
        <>
          {datos.sin_confirmar && (
            <div role="note" className="flex items-start gap-2 rounded-control bg-warning/10 border border-warning/40 px-4 py-3 mb-3">
              <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[15px] text-ink">Sin señal: disponibilidad sin confirmar. Se revisa al enviar; si alguien ya la tomó, eliges otra.</p>
            </div>
          )}
          <div className="flex items-start gap-2 rounded-control bg-secondary/10 border border-secondary/30 px-4 py-3 mb-4">
            <Info size={18} className="text-secondary shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-[15px] text-ink">
              {datos.categoria ? `Elige al menos una de ${CATEGORIAS[datos.categoria]}. Puedes elegir varias (máximo ${maximo}).`
                : datos.requerido ? `Elige al menos una. Puedes elegir varias (máximo ${maximo}).`
                : 'Esta fase no exige herramienta; elige las que vayas a usar, si usas alguna.'}
            </p>
          </div>

          <div className="relative mb-3">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-faint pointer-events-none" aria-hidden="true" />
            <input type="search" aria-label="Buscar herramienta" value={busqueda} onChange={e => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, código o ubicación" className={`${campo} pl-11`} />
          </div>

          <div role="group" aria-label="Filtrar por categoría" className="flex gap-2 overflow-x-auto pb-1 -mx-5 px-5 mb-3">
            {[...Object.keys(CATEGORIAS), TODAS].map(c => (
              <button key={c} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)}
                className={`h-12 px-4 shrink-0 rounded-full text-[15px] font-medium border
                  ${categoria === c ? 'bg-primary text-white border-primary' : 'bg-surface2 border-border text-ink'}`}>
                {c === TODAS ? 'Todas' : CATEGORIAS[c]}
              </button>
            ))}
          </div>

          <fieldset className="space-y-2 mb-3">
            <legend className="sr-only">Herramientas</legend>
            {visibles.length === 0 && (
              <p className="text-[15px] text-muted text-center py-6">
                {datos.equipos.some(e => e.disponible)
                  ? 'Ninguna herramienta coincide con la búsqueda o el filtro.'
                  : 'No hay herramientas disponibles en este momento. Avísale al líder de planta.'}
              </p>
            )}
            {visibles.map(e => {
              const elegido = elegidos.includes(e.id_maquina)
              const bloqueado = !e.disponible || (!elegido && elegidos.length >= maximo)
              return (
                <label key={e.id_maquina}
                  className={`flex items-center gap-3 min-h-16 rounded-card border px-4 py-3
                    ${elegido ? 'border-primary border-2 bg-primary/5' : 'border-border bg-surface'}
                    ${bloqueado ? 'opacity-60 bg-surface2' : ''}`}>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[17px] font-semibold text-ink">{e.nombre}</span>
                    <span className="block font-mono text-[13px] text-muted">
                      {[e.codigo, e.ubicacion].filter(Boolean).join(' · ')}
                    </span>
                    {e.motivo && <span className="block text-[13px] text-muted mt-0.5">{e.motivo}</span>}
                  </span>
                  <input type="checkbox" className="sr-only peer" checked={elegido} disabled={bloqueado}
                    onChange={() => alternar(e.id_maquina)} aria-label={e.nombre} />
                  <span aria-hidden="true"
                    className={`h-7 w-7 shrink-0 rounded-badge border-2 flex items-center justify-center
                      peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40
                      ${elegido ? 'bg-primary border-primary text-white' : 'border-border-strong'}`}>
                    {elegido && <Check size={18} />}
                  </span>
                </label>
              )
            })}
          </fieldset>

          <label className="flex items-center justify-between gap-3 min-h-12 text-[15px] text-ink mb-2">
            Mostrar también las no disponibles
            <input type="checkbox" checked={verTodas} onChange={e => setVerTodas(e.target.checked)}
              className="h-6 w-6 accent-primary" />
          </label>

          <div className="sticky bottom-0 bg-surface pt-3 -mx-5 px-5">
            {falta && <p role="status" className="text-[14px] text-warning mb-2">{falta}</p>}
            <button type="button" onClick={confirmar} disabled={Boolean(falta) || enviando} className={botonPrincipal}>
              <Play size={18} aria-hidden="true" />
              {enviando ? 'Iniciando…'
                : elegidos.length === 0 && !datos.requerido ? 'Iniciar sin herramienta'
                : `Iniciar actividad${elegidos.length ? ` (${elegidos.length})` : ''}`}
            </button>
          </div>
        </>
      )}
    </HojaInferior>
  )
}
