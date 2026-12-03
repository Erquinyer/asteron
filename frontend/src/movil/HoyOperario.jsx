import { useCallback, useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { ChevronDown, ClipboardCheck, History } from 'lucide-react'
import toast from 'react-hot-toast'
import { useFetch } from '../hooks/useFetch'
import { getEquiposTurno, getProgramacion, updateAvanceTurno, updateEstadoTurno } from '../api/programacion.service'
import { subirEvidencia } from '../api/evidencias.service'
import { preguntaEquipo } from '../components/programacion/useSeleccionHerramientas'
import Spinner from '../components/ui/Spinner'
import { getUser } from '../utils/auth'
import { problemaFoto } from '../utils/fotos'
import { fechaLarga, horaCorta, hoyLocal, isoDia } from './formato'
import TarjetaEnCurso from './componentes/TarjetaEnCurso'
import TarjetaProgramada from './componentes/TarjetaProgramada'
import SelectorHerramientas from './componentes/SelectorHerramientas'
import CompletarActividad from './componentes/CompletarActividad'
import { useActualizarAlDeslizar } from './deslizar'
import { guardarCopia, leerCopia } from './cola/almacen'
import { aplicarPendientes, fotosPendientes, MAX_FOTOS_PENDIENTES } from './cola/vista'

const mensaje = (err, porDefecto) => err.response?.data?.message || porDefecto
// La petición no llegó al servidor (sin señal): no hay respuesta
const sinRed = (err) => !err?.response

// Herramientas de una actividad: del servidor o, sin señal, de la última copia (SC-05).
// Fuera del componente para que sea estable (useSeleccionHerramientas la usa en un efecto).
async function cargarEquiposConCopia(id) {
  try {
    const r = await getEquiposTurno(id)
    guardarCopia(`equipos:${id}`, r.data).catch(() => {})
    return r
  } catch (err) {
    if (!sinRed(err)) throw err
    const copia = await leerCopia(`equipos:${id}`).catch(() => null)
    if (!copia) {
      throw Object.assign(new Error('Sin copia'), { response: { data: {
        message: 'Sin señal y sin una copia de las herramientas de esta actividad. Busca señal para iniciarla.',
      } } })
    }
    return { data: { ...copia.valor, sin_confirmar: true } }
  }
}

// Pantalla principal del operario (fase 1, diseño de referencia 02). El servidor
// entrega solo sus actividades (SC-03): la en curso va fija arriba, luego las de hoy
// y, plegadas, las de otros días. Sin señal (SC-05) muestra la última copia con las
// acciones pendientes aplicadas, y lo que se haga queda en la cola del celular.
export default function HoyOperario() {
  const { enLinea, recargarAlertas, cola } = useOutletContext()
  const idUsuario = getUser()?.id_usuario
  const [copiaDe, setCopiaDe] = useState(null)
  const copiadas = useRef(new Set())

  const cargarLista = useCallback(async () => {
    try {
      const r = await getProgramacion({ pendientes: 1 })
      setCopiaDe(null)
      guardarCopia(`actividades:${idUsuario}`, r.data).catch(() => {})
      // Copia de las herramientas de cada programada, para poder iniciarla sin señal
      for (const a of r.data.filter(x => x.estado === 'programado' && preguntaEquipo(x)).slice(0, 15)) {
        if (copiadas.current.has(a.id_programacion)) continue
        copiadas.current.add(a.id_programacion)
        cargarEquiposConCopia(a.id_programacion).catch(() => copiadas.current.delete(a.id_programacion))
      }
      return r
    } catch (err) {
      if (!sinRed(err)) throw err
      const copia = await leerCopia(`actividades:${idUsuario}`).catch(() => null)
      if (!copia) throw new Error('Sin señal y todavía no hay una copia de tus actividades en este celular')
      setCopiaDe(copia.guardada)
      return { data: copia.valor }
    }
  }, [idUsuario])

  const { data, loading, error, refresh } = useFetch(cargarLista, [cargarLista], { intervalMs: 60000 })
  const [iniciando,   setIniciando]   = useState(null)  // { item, reintento? }
  const [completando, setCompletando] = useState(null)
  const [verOtrosDias, setVerOtrosDias] = useState(false)
  const { sincronizar } = cola
  useActualizarAlDeslizar(useCallback(
    () => sincronizar().then(() => Promise.all([refresh(), recargarAlertas?.()])),
    [sincronizar, refresh, recargarAlertas]))

  // Al volver a la app (o a la pestaña) se recarga: pudieron programarle algo
  useEffect(() => {
    const alVolver = () => { if (document.visibilityState === 'visible') refresh() }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [refresh])

  // Cuando la cola termina de enviar, se trae del servidor cómo quedó todo
  useEffect(() => {
    if (cola.sincronizada) { refresh(); recargarAlertas?.() }
  }, [cola.sincronizada]) // eslint-disable-line react-hooks/exhaustive-deps

  const hoy = hoyLocal()
  const lista = aplicarPendientes(data || [], cola.acciones)
  const enCurso = lista.filter(a => a.estado === 'en_proceso')
  const programadas = lista.filter(a => a.estado === 'programado')
  const deHoy = programadas.filter(a => isoDia(a.fecha) === hoy)
  const otrosDias = programadas.filter(a => isoDia(a.fecha) !== hoy)
    .sort((a, b) => isoDia(a.fecha).localeCompare(isoDia(b.fecha)))
  // Misma regla que el servidor: no se inicia otra mientras haya una en curso
  const bloqueo = enCurso.length ? 'Termina la actividad en curso para iniciar otra' : null

  // Con señal va directo al servidor; sin señal, si la petición no llega o si la
  // actividad ya tiene algo en cola (para respetar el orden), se guarda en la cola.
  const hacer = async ({ item, accion, directo, ok, fallo }) => {
    if (enLinea && !item._pendiente) {
      try {
        await directo()
        if (ok) toast.success(ok)
        refresh()
        return true
      } catch (err) {
        if (!sinRed(err)) { toast.error(mensaje(err, fallo)); return false }
      }
    }
    await cola.encolar({
      id_programacion: item.id_programacion, id_proyecto: item.id_proyecto,
      resumen: { fase_nombre: item.fase_nombre, proyecto: item.proyecto }, ...accion,
    })
    toast('Guardado en el celular: se enviará cuando haya señal', { icon: '🕓' })
    return true
  }

  const iniciarCon = (item, id_maquinas, equipos) => hacer({
    item,
    accion: { tipo: 'iniciar', datos: { id_maquinas: id_maquinas?.length ? id_maquinas : undefined, equipos } },
    directo: () => updateEstadoTurno(item.id_programacion,
      id_maquinas === undefined ? { estado: 'en_proceso' } : { estado: 'en_proceso', id_maquinas }),
    ok: 'Actividad iniciada', fallo: 'No se pudo iniciar la actividad',
  })
  const iniciar = (item) => (preguntaEquipo(item) ? setIniciando({ item }) : iniciarCon(item))

  // Conflicto de herramienta al enviar: se eligen otras y se conserva la hora de inicio
  const elegirOtraHerramienta = (item) => setIniciando({ item, reintento: item._conflicto })
  const confirmarHerramientas = (item, ids, equipos) => (iniciando?.reintento
    ? cola.reintentarConHerramientas(iniciando.reintento, ids, equipos).then(() => true)
    : iniciarCon(item, ids, equipos))

  const guardarAvance = (item, porcentaje) => hacer({
    item,
    accion: { tipo: 'avance', datos: { porcentaje_avance: porcentaje } },
    directo: () => updateAvanceTurno(item.id_programacion, porcentaje),
    ok: 'Avance guardado', fallo: 'No se pudo guardar el avance',
  })

  const accionFoto = async (foto, descripcion = '') => ({
    tipo: 'foto',
    datos: { contenido: await foto.arrayBuffer(), tipo: foto.type, nombre: foto.name || 'foto.jpg', descripcion },
  })
  const subirFoto = (item, foto, descripcion = '') =>
    subirEvidencia({ foto, id_proyecto: item.id_proyecto, id_programacion: item.id_programacion, descripcion })
  const cabenFotos = (n) => {
    if (fotosPendientes(cola.acciones) + n <= MAX_FOTOS_PENDIENTES) return true
    toast.error(`Tienes ${fotosPendientes(cola.acciones)} fotos sin enviar: busca señal antes de tomar más`)
    return false
  }

  const tomarFoto = async (item, foto) => {
    const problema = problemaFoto(foto)
    if (problema) { toast.error(problema); return }
    if ((!enLinea || item._pendiente) && !cabenFotos(1)) return
    await hacer({
      item, accion: await accionFoto(foto),
      directo: () => subirFoto(item, foto), ok: 'Foto guardada', fallo: 'No se pudo subir la foto',
    })
  }

  // Primero se completa (eso es lo que no puede fallar en silencio); luego las
  // fotos. Sin señal, todo va a la cola en ese mismo orden.
  const completar = async (item, fotos, descripcion) => {
    if (!enLinea || item._pendiente) {
      if (fotos.length && !cabenFotos(fotos.length)) return false
      await hacer({ item, accion: { tipo: 'completar', datos: {} } })
      for (const foto of fotos) await hacer({ item, accion: await accionFoto(foto, descripcion) })
      return true
    }
    try {
      await updateEstadoTurno(item.id_programacion, { estado: 'completado' })
    } catch (err) {
      if (sinRed(err)) return completar({ ...item, _pendiente: true }, fotos, descripcion)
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

      {copiaDe && (
        <p className="flex items-center gap-2 text-[14px] text-muted -mt-3 mb-4">
          <History size={16} aria-hidden="true" /> Datos guardados a las {horaCorta(copiaDe)}
        </p>
      )}

      {loading && <div className="py-16 flex justify-center"><Spinner /></div>}
      {error && <p role="alert" className="text-[15px] text-error">{error}</p>}

      {!loading && !error && (
        <div className="space-y-6">
          {enCurso.map(item => (
            <TarjetaEnCurso key={item.id_programacion} item={item}
              onGuardarAvance={guardarAvance} onFoto={tomarFoto} onCompletar={setCompletando}
              onElegirHerramienta={elegirOtraHerramienta} onDescartar={cola.descartar} />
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
                  <TarjetaProgramada key={item.id_programacion} item={item} hoy={hoy} bloqueo={bloqueo} onIniciar={iniciar} />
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
                    <TarjetaProgramada key={item.id_programacion} item={item} hoy={hoy} bloqueo={bloqueo} onIniciar={iniciar} />
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}

      {iniciando && (
        <SelectorHerramientas item={iniciando.item} cargar={cargarEquiposConCopia}
          onConfirmar={confirmarHerramientas} onClose={() => setIniciando(null)} />
      )}
      {completando && <CompletarActividad item={completando} onConfirmar={completar} onClose={() => setCompletando(null)} />}
    </div>
  )
}
