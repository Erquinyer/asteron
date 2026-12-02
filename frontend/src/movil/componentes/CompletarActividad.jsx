import { useEffect, useRef, useState } from 'react'
import { Camera, CheckCircle2, ImagePlus, X } from 'lucide-react'
import { TIPOS_PERMITIDOS, problemaFoto } from '../../utils/fotos'
import HojaInferior from './HojaInferior'
import { duracion, horaCorta } from '../formato'
import { botonPrincipal, botonSecundario, campo, etiqueta, etiquetaMono, tarjeta } from '../estilos'

const MAX_FOTOS = 3

// Completar y evidencia (prompt 4 del análisis; Stitch no la generó): resumen de
// tiempos y fotos opcionales del trabajo terminado. Las horas reales las pone el
// servidor; aquí solo se muestran para que el operario confirme.
export default function CompletarActividad({ item, onConfirmar, onClose }) {
  const [fotos, setFotos]           = useState([])   // [{ archivo, vista }]
  const [descripcion, setDescripcion] = useState('')
  const [error, setError]           = useState('')
  const [enviando, setEnviando]     = useState(false)
  const camara  = useRef(null)
  const galeria = useRef(null)
  // Las vistas previas ocupan memoria: se liberan al cerrar la hoja
  const vistas  = useRef([])
  useEffect(() => { vistas.current = fotos.map(f => f.vista) }, [fotos])
  useEffect(() => () => vistas.current.forEach(URL.revokeObjectURL), [])

  const ahora = new Date()
  const realMin = item.hora_inicio ? Math.round((ahora - new Date(item.hora_inicio)) / 60000) : null
  const exceso = realMin != null && item.tiempo_estimado ? realMin - item.tiempo_estimado : 0

  const agregar = (archivos) => {
    setError('')
    for (const archivo of archivos) {
      const problema = problemaFoto(archivo)
      if (problema) { setError(problema); continue }
      setFotos(actual => actual.length >= MAX_FOTOS ? actual : [...actual, { archivo, vista: URL.createObjectURL(archivo) }])
    }
  }
  const quitar = (i) => setFotos(actual => {
    URL.revokeObjectURL(actual[i].vista)
    return actual.filter((_, n) => n !== i)
  })

  const confirmar = async () => {
    setEnviando(true)
    const listo = await onConfirmar(item, fotos.map(f => f.archivo), descripcion.trim())
    setEnviando(false)
    if (listo) onClose()
  }

  const entrada = (ref, props) => (
    <input ref={ref} type="file" accept={TIPOS_PERMITIDOS.join(',')} className="hidden" {...props}
      onChange={e => { agregar([...(e.target.files || [])]); e.target.value = '' }} />
  )

  return (
    <HojaInferior titulo={`¿Terminaste ${item.fase_nombre || 'la actividad'}?`} onClose={onClose}>
      <div className={`${tarjeta} p-4 mb-5`}>
        <p className="text-[15px] text-muted">{[item.proyecto, item.item_producto].filter(Boolean).join(' · ')}</p>
        <dl className="grid grid-cols-3 gap-2 mt-3">
          <div>
            <dt className={etiquetaMono}>Inicio</dt>
            <dd className="font-mono text-[17px] text-ink">{item.hora_inicio ? horaCorta(item.hora_inicio) : '—'}</dd>
          </div>
          <div>
            <dt className={etiquetaMono}>Ahora</dt>
            <dd className="font-mono text-[17px] text-ink">{horaCorta(ahora)}</dd>
          </div>
          <div>
            <dt className={etiquetaMono}>Tiempo real</dt>
            <dd className="font-mono text-[17px] text-ink whitespace-nowrap">{duracion(realMin)}</dd>
          </div>
        </dl>
        {item.tiempo_estimado > 0 && (
          <p className="text-[14px] text-muted mt-3">
            Estimado {duracion(item.tiempo_estimado)}
            {exceso > 0 && (
              <span className="ml-2 rounded-full bg-warning/15 text-warning font-semibold px-2 py-0.5">+{duracion(exceso)}</span>
            )}
          </p>
        )}
      </div>

      <h3 className="text-[17px] font-semibold text-ink mb-3">Evidencia del trabajo (opcional)</h3>
      {error && <p role="alert" className="text-[15px] text-error mb-3">{error}</p>}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <button type="button" onClick={() => camara.current?.click()} disabled={fotos.length >= MAX_FOTOS}
          className="h-24 rounded-card border-2 border-dashed border-primary/50 text-primary text-[15px] font-semibold
            flex flex-col items-center justify-center gap-1 disabled:opacity-50">
          <Camera size={26} aria-hidden="true" /> Tomar foto
        </button>
        <button type="button" onClick={() => galeria.current?.click()} disabled={fotos.length >= MAX_FOTOS}
          className="h-24 rounded-card border border-border text-ink text-[15px] font-semibold
            flex flex-col items-center justify-center gap-1 disabled:opacity-50">
          <ImagePlus size={26} aria-hidden="true" /> Elegir de la galería
        </button>
      </div>
      {entrada(camara, { capture: 'environment', 'aria-label': 'Foto desde la cámara' })}
      {entrada(galeria, { multiple: true, 'aria-label': 'Fotos de la galería' })}

      {fotos.length > 0 && (
        <ul aria-label="Fotos elegidas" className="flex gap-3 mb-4">
          {fotos.map((f, i) => (
            <li key={f.vista} className="relative">
              <img src={f.vista} alt={`Foto ${i + 1}`} className="h-20 w-20 rounded-control object-cover border border-border" />
              <button type="button" onClick={() => quitar(i)} aria-label={`Quitar foto ${i + 1}`}
                className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-surface border border-border flex items-center justify-center text-ink">
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {fotos.length > 0 && (
        <div className="mb-4">
          <label htmlFor="m-descripcion-foto" className={etiqueta}>Descripción de las fotos (opcional)</label>
          <input id="m-descripcion-foto" value={descripcion} onChange={e => setDescripcion(e.target.value)}
            maxLength={255} className={campo} />
        </div>
      )}

      <div className="space-y-3 pt-2">
        <button type="button" onClick={confirmar} disabled={enviando} className={botonPrincipal}>
          <CheckCircle2 size={20} aria-hidden="true" /> {enviando ? 'Completando…' : 'Completar actividad'}
        </button>
        <button type="button" onClick={onClose} className={botonSecundario}>Volver</button>
      </div>
    </HojaInferior>
  )
}
