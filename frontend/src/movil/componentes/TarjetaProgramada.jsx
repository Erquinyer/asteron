import { AlertTriangle, CalendarDays, Clock, Play, Timer } from 'lucide-react'
import { duracion, fechaCorta, isoDia } from '../formato'
import { botonSecundario, tarjeta } from '../estilos'

// Una actividad programada (diseño de referencia 02). Estado con color + ícono +
// palabra: "Programada" hoy, "Atrasada" si su día ya pasó, o la fecha si es futura.
// Se puede iniciar sin señal (SC-05); no, si hay otra en curso (bloqueo).
export default function TarjetaProgramada({ item, hoy, bloqueo, onIniciar }) {
  const dia = isoDia(item.fecha)
  const estado = dia === hoy ? { texto: 'Programada', Icono: Clock, clase: 'bg-surface2 text-muted' }
    : dia < hoy ? { texto: `Atrasada · ${fechaCorta(dia)}`, Icono: AlertTriangle, clase: 'bg-warning/15 text-warning' }
    : { texto: fechaCorta(dia), Icono: CalendarDays, clase: 'bg-primary/10 text-primary' }
  const IconoEstado = estado.Icono

  return (
    <li className={`${tarjeta} p-4`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[18px] font-semibold text-ink">{item.fase_nombre || 'Actividad'}</h3>
        <span className={`inline-flex items-center gap-1 shrink-0 rounded-full px-2.5 py-1 text-[13px] font-medium ${estado.clase}`}>
          <IconoEstado size={14} aria-hidden="true" /> {estado.texto}
        </span>
      </div>
      <p className="text-[15px] text-muted mt-1">
        {[item.proyecto, item.item_producto].filter(Boolean).join(' · ')}
      </p>
      {item.tiempo_estimado > 0 && (
        <p className="font-mono text-[14px] text-muted mt-2 inline-flex items-center gap-1.5">
          <Timer size={15} aria-hidden="true" /> {duracion(item.tiempo_estimado)}
        </p>
      )}
      {item.observaciones && <p className="text-[14px] text-ink mt-2 line-clamp-3">{item.observaciones}</p>}
      <button type="button" onClick={() => onIniciar(item)} disabled={Boolean(bloqueo)}
        aria-label={`Iniciar ${item.fase_nombre || 'actividad'}${item.proyecto ? ` de ${item.proyecto}` : ''}`}
        className={`${botonSecundario} mt-4 text-primary`}>
        <Play size={18} aria-hidden="true" /> Iniciar
      </button>
      {bloqueo && <p className="text-[13px] text-muted mt-2 text-center">{bloqueo}</p>}
    </li>
  )
}
