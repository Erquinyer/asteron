import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Camera, CheckCircle2, CloudUpload, PlayCircle, Wrench } from 'lucide-react'
import { TIPOS_PERMITIDOS } from '../../utils/fotos'
import { cronometro, duracion, equiposDe } from '../formato'

// Tiempo transcurrido desde la hora de inicio (la pone el servidor al iniciar)
function useTranscurrido(inicio) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return inicio ? ahora - new Date(inicio).getTime() : 0
}

// Avance de 0 a 90 % en pasos de 10: el 100 % es "Completar", igual que en la web
// (el API acepta hasta 99). Ajuste 1 de la sección 10.2 del análisis.
function ControlAvance({ valor, deshabilitado, onGuardar }) {
  const [avance, setAvance] = useState(valor ?? 0)
  const [guardando, setGuardando] = useState(false)
  const cambiado = avance !== (valor ?? 0)

  const guardar = async () => {
    setGuardando(true)
    await onGuardar(avance)
    setGuardando(false)
  }

  return (
    <div className="rounded-control bg-black/15 p-4">
      <div className="flex items-center justify-between mb-3">
        <label htmlFor="m-avance" className="text-[15px] font-semibold">Avance</label>
        <span className="font-mono text-[18px] font-semibold" aria-hidden="true">{avance} %</span>
      </div>
      <input id="m-avance" type="range" min={0} max={90} step={10} value={avance}
        onChange={e => setAvance(Number(e.target.value))} disabled={deshabilitado}
        aria-valuetext={`${avance} %`} className="w-full h-10 accent-white" />
      <div className="flex justify-between font-mono text-[12px] text-white/70" aria-hidden="true">
        <span>0 %</span><span>90 %</span>
      </div>
      {cambiado && (
        <button type="button" onClick={guardar} disabled={guardando || deshabilitado}
          className="mt-3 h-12 w-full rounded-control bg-white/20 text-white text-[15px] font-semibold disabled:opacity-60">
          {guardando ? 'Guardando…' : 'Guardar avance'}
        </button>
      )}
    </div>
  )
}

// La actividad en curso, fija arriba (diseño de referencia 02). Sin señal (SC-05)
// sigue funcionando: lo que se hace queda en la cola ("Pendiente de enviar") y, si
// al enviar hay un conflicto, se muestra aquí mismo (ajuste 4 del análisis).
export default function TarjetaEnCurso({ item, onGuardarAvance, onFoto, onCompletar, onElegirHerramienta, onDescartar }) {
  const conflicto = item._conflicto
  const transcurrido = useTranscurrido(item.hora_inicio)
  const entradaFoto = useRef(null)
  const estimadoMs = (item.tiempo_estimado || 0) * 60000
  const exceso = estimadoMs ? Math.round((transcurrido - estimadoMs) / 60000) : 0
  const porcentajeTiempo = estimadoMs ? Math.min(100, (transcurrido / estimadoMs) * 100) : 0

  return (
    <section aria-label={`En curso: ${item.fase_nombre || 'Actividad'}`}
      className="rounded-card bg-primary text-white p-5 shadow-btn space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[13px] font-semibold uppercase tracking-wide">
            <PlayCircle size={16} aria-hidden="true" /> En curso
          </span>
          {item._pendiente && !conflicto && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning px-2.5 py-1 text-[12px] font-semibold">
              <CloudUpload size={14} aria-hidden="true" /> Pendiente de enviar
            </span>
          )}
        </span>
        {item.tiempo_estimado > 0 && (
          <span className="font-mono text-[13px] text-white/80">Estimado {duracion(item.tiempo_estimado)}</span>
        )}
      </div>

      <div>
        <h2 className="text-[20px] font-semibold leading-snug">
          {item.fase_nombre || 'Actividad'}{item.proyecto ? ` · ${item.proyecto}` : ''}
        </h2>
        {item.item_producto && <p className="text-[15px] text-white/80">{item.item_producto}</p>}
      </div>

      <div>
        <p className="font-mono text-[34px] font-semibold tracking-tight" aria-label="Tiempo transcurrido">
          {cronometro(transcurrido)}
        </p>
        {estimadoMs > 0 && (
          <>
            <div className="mt-2 h-2 rounded-full bg-white/25 overflow-hidden" aria-hidden="true">
              <div className={`h-full rounded-full ${exceso > 0 ? 'bg-warning' : 'bg-secondary'}`}
                style={{ width: `${porcentajeTiempo}%` }} />
            </div>
            {exceso > 0 && (
              <p className="mt-2 inline-flex rounded-full bg-warning px-3 py-1 text-[13px] font-semibold">
                +{duracion(exceso)} sobre lo estimado
              </p>
            )}
          </>
        )}
      </div>

      {equiposDe(item).length > 0 && (
        <ul aria-label="Herramientas en uso" className="flex flex-wrap gap-2">
          {equiposDe(item).map(e => (
            <li key={e.id_maquina} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[14px]">
              <Wrench size={14} aria-hidden="true" /> {e.nombre}
            </li>
          ))}
        </ul>
      )}

      {/* key: si el avance cambia en el servidor (otra persona, otra pestaña), el control se reinicia */}
      {conflicto && (
        <div role="alert" className="rounded-control bg-white text-ink p-4 border-2 border-error">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-error">
            <AlertCircle size={18} aria-hidden="true" /> No se pudo {conflicto.tipo === 'iniciar' ? 'iniciar' : 'enviar'}
          </p>
          <p className="text-[15px] mt-1">{conflicto.error?.mensaje}</p>
          {conflicto.error?.herramienta && (
            <p className="text-[13px] text-muted mt-1">Se conservará la hora de inicio de las {new Date(conflicto.creada).toTimeString().slice(0, 5)}.</p>
          )}
          <button type="button" className="mt-3 h-12 w-full rounded-control bg-error text-white text-[15px] font-semibold"
            onClick={() => (conflicto.error?.herramienta ? onElegirHerramienta(item) : onDescartar(conflicto))}>
            {conflicto.error?.herramienta ? 'Elegir herramienta' : 'Descartar'}
          </button>
        </div>
      )}

      <ControlAvance key={item.porcentaje_avance} valor={item.porcentaje_avance} deshabilitado={Boolean(conflicto)}
        onGuardar={(avance) => onGuardarAvance(item, avance)} />

      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={() => entradaFoto.current?.click()}
          className="h-14 rounded-card bg-white/15 text-white text-[16px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
          <Camera size={20} aria-hidden="true" /> Tomar foto
        </button>
        <button type="button" onClick={() => onCompletar(item)} disabled={Boolean(conflicto)}
          className="h-14 rounded-card bg-white text-primary text-[16px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
          <CheckCircle2 size={20} aria-hidden="true" /> Completar
        </button>
      </div>
      <input ref={entradaFoto} type="file" accept={TIPOS_PERMITIDOS.join(',')} capture="environment"
        className="hidden" aria-label="Foto de la actividad"
        onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFoto(item, f) }} />
    </section>
  )
}
