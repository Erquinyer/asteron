import { useEffect, useMemo, useState } from 'react'
import { getEquiposTurno } from '../../api/programacion.service'

export const CATEGORIAS = {
  maquinaria_pesada:     'Maquinaria pesada',
  equipo_mig:            'Soldadura MIG',
  herramienta_electrica: 'Herramienta eléctrica',
}
export const TODAS = 'todas'

// Si la fase usa equipo (o la actividad no tiene fase), al iniciar se pregunta cuál
export const preguntaEquipo = (item) => !item.id_fase_proyecto || item.categoria_equipo != null

const normalizar = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

// Lógica de "¿Qué herramientas vas a usar?" (SC-01/SC-02), compartida por el modal
// de la web (IniciarActividadModal) y la hoja de la app móvil (SelectorHerramientas).
// La lista sale de GET /programacion/:id/equipos; se busca por nombre, código o
// ubicación y se filtra por categoría. Si la fase exige una categoría, al menos una
// de las elegidas debe ser de ella. El servidor vuelve a validar al guardar (otra
// persona pudo tomar un equipo mientras tanto).
// cargar: de dónde sale la lista (la app móvil usa una copia guardada sin señal, SC-05)
export function useSeleccionHerramientas(item, cargar = getEquiposTurno) {
  const [datos,       setDatos]       = useState(null)
  const [error,       setError]       = useState(null)
  const [elegidos,    setElegidos]    = useState([])
  const [busqueda,    setBusqueda]    = useState('')
  const [categoria,   setCategoria]   = useState(TODAS)
  const [verTodas,    setVerTodas]    = useState(false)

  useEffect(() => {
    let vigente = true
    cargar(item.id_programacion)
      .then(({ data }) => {
        if (!vigente) return
        setDatos(data)
        setCategoria(data.categoria || TODAS)
        const disponibles = new Set(data.equipos.filter(e => e.disponible).map(e => e.id_maquina))
        setElegidos((data.seleccionados || []).filter(id => disponibles.has(id)))
      })
      .catch(err => { if (vigente) setError(err.response?.data?.message || 'No se pudieron cargar las herramientas') })
    return () => { vigente = false }
  }, [item.id_programacion, cargar])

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

  return {
    datos, error, elegidos, alternar, busqueda, setBusqueda, categoria, setCategoria,
    verTodas, setVerTodas, porId, maximo, visibles, conteoPorCategoria, falta,
  }
}
