import { AlertTriangle, CloudOff } from 'lucide-react'
import { useFetch } from '../../hooks/useFetch'
import { getSincronizaciones } from '../../api/programacion.service'

const ACCIONES = { iniciar: 'Inicio', completar: 'Fin', avance: 'Avance', foto: 'Foto' }

const hora = (v) => {
  if (!v) return '—'
  const d = new Date(v)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Marca "Registrada sin conexión" (SC-05): ícono en la lista y la tarjeta de una
// actividad con acciones que llegaron desde la cola de la app. Advertencia si
// alguna hora se ajustó, para que la coordinación la revise.
export function MarcaSinConexion({ item, conTexto = false }) {
  if (!item.acciones_sin_conexion) return null
  const ajustadas = Number(item.horas_ajustadas) || 0
  const texto = ajustadas
    ? `Registrada sin conexión · ${ajustadas === 1 ? '1 hora ajustada' : `${ajustadas} horas ajustadas`}`
    : 'Registrada sin conexión'
  const Icono = ajustadas ? AlertTriangle : CloudOff
  return (
    <span title={texto} aria-label={conTexto ? undefined : texto}
      className={`inline-flex items-center gap-1 align-middle ${ajustadas ? 'text-warning' : 'text-secondary'}`}>
      <Icono size={13} aria-hidden="true" />
      {conTexto && <span className="text-[11px] font-medium">{texto}</span>}
    </span>
  )
}

// Detalle: cada acción con la hora del celular, la que quedó guardada y, si se
// ajustó, por qué. Si la hora no es la correcta se corrige con "Corregir tiempos".
// Solo consulta el servidor si la actividad tiene acciones sin conexión.
export default function RegistroSinConexion({ item }) {
  return item.acciones_sin_conexion ? <Registro item={item} /> : null
}

function Registro({ item }) {
  const { data, loading, error } = useFetch(() => getSincronizaciones(item.id_programacion), [item.id_programacion])

  return (
    <section aria-label="Registrada sin conexión" className="bg-surface2 rounded-[11px] p-4 space-y-2">
      <p className="flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[.08em] text-faint">
        <CloudOff size={12} aria-hidden="true" /> Registrada sin conexión
      </p>
      <p className="text-[12px] text-muted">
        El operario hizo estas acciones sin señal; la app las envió después con la hora del celular.
      </p>
      {loading && <p className="text-[12px] text-faint">Cargando…</p>}
      {error && <p role="alert" className="text-[12px] text-error">{error}</p>}
      {data?.length > 0 && (
        <table className="w-full text-[12px]">
          <thead>
            <tr className="text-left text-faint">
              <th className="font-medium py-1">Acción</th>
              <th className="font-medium py-1">Celular</th>
              <th className="font-medium py-1">Guardada</th>
              <th className="font-medium py-1">Estado</th>
            </tr>
          </thead>
          <tbody>
            {data.map(s => (
              <tr key={s.id_sincronizacion} className="border-t border-border">
                <td className="py-1.5 text-ink">{ACCIONES[s.accion] || s.accion}</td>
                <td className="py-1.5 font-mono text-muted">{hora(s.hora_dispositivo)}</td>
                <td className="py-1.5 font-mono text-ink">{hora(s.hora_aplicada)}</td>
                <td className="py-1.5">
                  {s.ajustada
                    ? <span className="inline-flex items-center gap-1 text-warning"><AlertTriangle size={12} aria-hidden="true" />{s.motivo}</span>
                    : s.accion === 'avance'
                      ? <span className="text-muted">El avance no usa hora</span>
                      : <span className="text-success">Hora del celular</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
