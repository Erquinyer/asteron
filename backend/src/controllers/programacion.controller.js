import ExcelJS from 'exceljs'
import pool from '../config/db.js'
import { esFechaPasada, hoyISO, fechaColumnaISO } from '../utils/dates.js'
import { ErrorApp, responderError } from '../utils/errores.js'
import {
  leerFilas, cargarContexto, resolverFila, valoresParaMostrar, COLUMNAS_PLANTILLA,
  crearRegistroSimulado, estaOcupadoSimulado, marcarOcupadoSimulado,
} from '../utils/importProgramacion.js'

// Recalcula estado + porcentaje_avance de una fase a partir de sus turnos vinculados
// (no cancelados). Se llama después de cualquier cambio en programacion_planta que
// toque una fase: crear, iniciar, ajustar avance, completar, cancelar o eliminar.
export const recomputeFase = async (id_fase_proyecto) => {
  if (!id_fase_proyecto) return

  const [turnos] = await pool.query(
    `SELECT estado, porcentaje_avance FROM programacion_planta
     WHERE id_fase_proyecto = ? AND estado != 'cancelado'`,
    [id_fase_proyecto])

  // Sin turnos activos vinculados: la fase queda bajo control manual (ProyectoDetalle)
  if (turnos.length === 0) return

  const avance = Math.round(
    turnos.reduce((sum, t) => sum + t.porcentaje_avance, 0) / turnos.length)
  const estado = turnos.every(t => t.estado === 'completado') ? 'completada'
    : turnos.every(t => t.estado === 'programado') ? 'pendiente'
    : 'en_curso'

  const [[fase]] = await pool.query(
    'SELECT estado, porcentaje_avance FROM fases_proyecto WHERE id_fase_proyecto = ?',
    [id_fase_proyecto])
  if (!fase || (fase.estado === estado && fase.porcentaje_avance === avance)) return

  await pool.query(
    'UPDATE fases_proyecto SET estado=?, porcentaje_avance=? WHERE id_fase_proyecto=?',
    [estado, avance, id_fase_proyecto])

  await pool.query(
    `INSERT INTO historial_fases (id_fase_proyecto, estado_anterior, estado_nuevo, porcentaje, observacion)
     VALUES (?,?,?,?,?)`,
    [id_fase_proyecto, fase.estado, estado, avance, 'Actualizado automáticamente desde Programación de planta'])
}

// Operarios y máquinas no disponibles para una actividad nueva: los que tienen
// una actividad en_proceso ahora mismo (bloqueo en tiempo real, sin importar la
// fecha) más, si se indica ?fecha=, los que ya tienen un turno programado o en
// proceso ese mismo día (evita doble-reserva en fechas futuras).
export const getOcupados = async (req, res) => {
  const { fecha } = req.query
  try {
    const [rows] = await pool.query(
      fecha
        ? `SELECT id_operario, id_maquina FROM programacion_planta
           WHERE estado = 'en_proceso'
              OR (fecha = ? AND estado IN ('programado','en_proceso'))`
        : `SELECT id_operario, id_maquina FROM programacion_planta WHERE estado = 'en_proceso'`,
      fecha ? [fecha] : [])
    res.json({
      operarios: [...new Set(rows.map(r => r.id_operario).filter(Boolean))],
      maquinas:  [...new Set(rows.map(r => r.id_maquina).filter(Boolean))],
    })
  } catch (err) {
    responderError(res, err, 'programacion.getOcupados', 'Error al obtener disponibilidad')
  }
}

export const getAll = async (req, res) => {
  // Rango de fechas: ?desde=YYYY-MM-DD&hasta=YYYY-MM-DD (vista semana / mes) o
  // ?fecha=YYYY-MM-DD (vista día, comportamiento por defecto). Con ?proyecto=X
  // y sin fechas devuelve todos los turnos de ese proyecto (Programación lo usa
  // para saber a qué día saltar al llegar desde ProyectoDetalle.jsx). Con
  // ?pendientes=1 y sin fechas, todos los turnos programados o en curso (vista
  // "Pendientes", la de entrada a Programación).
  const hoy = hoyISO()
  const { proyecto } = req.query
  const pendientes = req.query.pendientes === '1'
  const sinFechas = !req.query.desde && !req.query.fecha && !req.query.hasta
  const desde = req.query.desde || req.query.fecha || hoy
  const hasta = req.query.hasta || req.query.fecha || desde
  const condiciones = []
  const valores = []
  if (!((proyecto || pendientes) && sinFechas)) {
    condiciones.push('pp.fecha BETWEEN ? AND ?')
    valores.push(desde, hasta)
  }
  if (pendientes) condiciones.push("pp.estado IN ('programado','en_proceso')")
  if (proyecto) {
    condiciones.push('pp.id_proyecto = ?')
    valores.push(Number(proyecto))
  }
  try {
    const [rows] = await pool.query(`
      SELECT pp.*,
             u.nombre  AS operario,
             m.nombre  AS maquina,  m.codigo AS maquina_codigo,
             pr.nombre AS proyecto,
             cl.nombre AS cliente,
             fe.nombre AS fase_nombre, fe.categoria_equipo,
             dp.producto AS item_producto
      FROM programacion_planta pp
      LEFT JOIN usuarios       u  ON pp.id_operario      = u.id_usuario
      LEFT JOIN maquinaria     m  ON pp.id_maquina       = m.id_maquina
      LEFT JOIN proyectos      pr ON pp.id_proyecto      = pr.id_proyecto
      LEFT JOIN pedidos        pe ON pr.id_pedido        = pe.id_pedido
      LEFT JOIN clientes       cl ON pe.id_cliente       = cl.id_cliente
      LEFT JOIN fases_proyecto fp ON pp.id_fase_proyecto = fp.id_fase_proyecto
      LEFT JOIN fases_estandar fe ON fp.id_fase_estandar = fe.id_fase_estandar
      LEFT JOIN detalle_pedido dp ON fp.id_detalle_pedido = dp.id_detalle
      WHERE ${condiciones.join(' AND ')}
      ORDER BY pp.fecha,
               FIELD(pp.estado,'en_proceso','programado','completado','cancelado')`,
      valores)
    res.json(rows)
  } catch (err) {
    responderError(res, err, 'programacion.getAll', 'Error al obtener programación')
  }
}

// GET /fase/:idFase — actividades (turnos) vinculadas a una fase concreta de un
// proyecto. Se usa en ProyectoDetalle para ver el detalle sin salir del módulo.
export const getByFase = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT pp.id_programacion, pp.fecha, pp.estado, pp.porcentaje_avance,
             pp.tiempo_estimado, pp.tiempo_real, pp.observaciones,
             u.nombre AS operario,
             m.nombre AS maquina, m.codigo AS maquina_codigo
      FROM programacion_planta pp
      LEFT JOIN usuarios   u ON pp.id_operario = u.id_usuario
      LEFT JOIN maquinaria m ON pp.id_maquina  = m.id_maquina
      WHERE pp.id_fase_proyecto = ?
      ORDER BY pp.fecha DESC,
               FIELD(pp.estado,'en_proceso','programado','completado','cancelado')`,
      [req.params.idFase])
    res.json(rows)
  } catch (err) {
    responderError(res, err, 'programacion.getByFase', 'Error al obtener actividades de la fase')
  }
}

// ── Equipo de una actividad ───────────────────────────────────────────────────
// El equipo (máquina o herramienta) lo elige el OPERARIO al iniciar la actividad.
// Al programar, la coordinación puede dejarlo vacío o sugerir uno, que el operario
// confirma o cambia. La fase dice si hace falta equipo y de qué categoría
// (fases_estandar.categoria_equipo); una actividad sin fase lo exige sin categoría.
const ESTADOS_EQUIPO_USABLE = ['activa', 'sin_asignar']
const ESTADO_EQUIPO_TEXTO = {
  en_mantenimiento: 'en mantenimiento', inactiva: 'inactivo', guardada: 'guardado', dado_de_baja: 'dado de baja',
}

export const reglaEquipo = (fase) => ({
  requerido: !fase || fase.categoria_equipo !== null,
  categoria: fase?.categoria_equipo ?? null,
})

// Que el equipo exista, se pueda usar y sea de la categoría de la fase. Con
// `bloquear` (dentro de una transacción) toma la fila con FOR UPDATE: si dos
// operarios eligen el mismo equipo a la vez, el segundo espera y ve el primero.
export const verificarEquipo = async (db, { id_maquina, categoria, bloquear = false }) => {
  const [[equipo]] = await db.query(
    `SELECT categoria, estado FROM maquinaria WHERE id_maquina = ?${bloquear ? ' FOR UPDATE' : ''}`, [id_maquina])
  if (!equipo) return { status: 404, message: 'El equipo indicado no existe' }
  if (!ESTADOS_EQUIPO_USABLE.includes(equipo.estado)) {
    return { status: 409, message: `Ese equipo no se puede usar: está ${ESTADO_EQUIPO_TEXTO[equipo.estado] || equipo.estado}` }
  }
  if (categoria && equipo.categoria !== categoria) {
    return { status: 400, message: 'Ese equipo no es de la categoría que exige la fase' }
  }
  return null
}

// Reglas de negocio de un turno (fecha, disponibilidad de operario/máquina ese
// día, estado de la fase) SIN escribir en la BD — solo lectura. La usan
// `crearTurnoInterno` antes de insertar y `previsualizarImportar` para el
// dry-run de la importación masiva. Devuelve { ok: true } o { ok: false, status, message }.
export const validarTurnoInterno = async ({ fecha, id_operario, id_maquina, id_proyecto, id_fase_proyecto }) => {
  if (!fecha || !id_operario) {
    return { ok: false, status: 400, message: 'Fecha y operario son requeridos' }
  }
  if (esFechaPasada(fecha)) {
    return { ok: false, status: 400, message: 'No se puede programar una actividad en una fecha pasada' }
  }
  if (id_proyecto && !id_fase_proyecto) {
    return { ok: false, status: 400, message: 'Selecciona la fase específica del proyecto' }
  }

  // El equipo es opcional al programar (lo elige el operario al iniciar); si la
  // coordinación sugiere uno, debe ser de la categoría que exige la fase.
  let categoria = null
  if (id_fase_proyecto) {
    const [[fase]] = await pool.query(`
      SELECT fp.estado, fe.requiere_turno, fe.categoria_equipo
      FROM fases_proyecto fp JOIN fases_estandar fe ON fp.id_fase_estandar = fe.id_fase_estandar
      WHERE fp.id_fase_proyecto = ?`, [id_fase_proyecto])
    if (!fase) {
      return { ok: false, status: 404, message: 'La fase indicada no existe' }
    }
    if (!fase.requiere_turno) {
      return { ok: false, status: 400, message: 'Esa fase no se programa desde Programación de planta' }
    }
    if (fase.estado === 'completada') {
      return { ok: false, status: 409, message: 'Esa fase ya está completada; no admite nuevas actividades' }
    }
    categoria = fase.categoria_equipo
  }

  const [[operarioOcupado]] = await pool.query(
    `SELECT 1 FROM programacion_planta
     WHERE id_operario=? AND (estado='en_proceso' OR (fecha=? AND estado IN ('programado','en_proceso'))) LIMIT 1`,
    [id_operario, fecha])
  if (operarioOcupado) {
    return { ok: false, status: 409, message: 'El operario ya tiene una actividad asignada ese día' }
  }

  if (id_maquina) {
    const problema = await verificarEquipo(pool, { id_maquina, categoria })
    if (problema) return { ok: false, ...problema }
    const [[maquinaOcupada]] = await pool.query(
      `SELECT 1 FROM programacion_planta
       WHERE id_maquina=? AND (estado='en_proceso' OR (fecha=? AND estado IN ('programado','en_proceso'))) LIMIT 1`,
      [id_maquina, fecha])
    if (maquinaOcupada) {
      return { ok: false, status: 409, message: 'La máquina ya está reservada ese día en otra actividad' }
    }
  }

  return { ok: true }
}

// Crea el turno: valida con `validarTurnoInterno` y, si pasa, inserta.
// Compartida entre el endpoint POST individual y el importador masivo
// (backend/src/utils/importProgramacion.js) — así ambos caminos quedan
// siempre en sincro. Devuelve { ok: true, turno } o { ok: false, status, message }.
export const crearTurnoInterno = async (datos) => {
  const { fecha, id_operario, id_maquina, id_proyecto, id_fase_proyecto, tiempo_estimado, observaciones } = datos

  const validacion = await validarTurnoInterno(datos)
  if (!validacion.ok) return validacion

  const [result] = await pool.query(
    `INSERT INTO programacion_planta (fecha, id_operario, id_maquina, id_proyecto, id_fase_proyecto, tiempo_estimado, estado, porcentaje_avance, observaciones)
     VALUES (?,?,?,?,?,?,?,?,?)`,
    [fecha, id_operario, id_maquina || null, id_proyecto || null,
     id_fase_proyecto || null, tiempo_estimado || 480, 'programado', 0, observaciones || null])

  if (id_fase_proyecto) await recomputeFase(id_fase_proyecto)

  const [[turno]] = await pool.query(`
    SELECT pp.*, u.nombre AS operario, m.nombre AS maquina, m.codigo AS maquina_codigo,
           pr.nombre AS proyecto, fe.nombre AS fase_nombre,
           dp.producto AS item_producto
    FROM programacion_planta pp
    LEFT JOIN usuarios       u  ON pp.id_operario      = u.id_usuario
    LEFT JOIN maquinaria     m  ON pp.id_maquina       = m.id_maquina
    LEFT JOIN proyectos      pr ON pp.id_proyecto      = pr.id_proyecto
    LEFT JOIN fases_proyecto fp ON pp.id_fase_proyecto = fp.id_fase_proyecto
    LEFT JOIN fases_estandar fe ON fp.id_fase_estandar = fe.id_fase_estandar
    LEFT JOIN detalle_pedido dp ON fp.id_detalle_pedido = dp.id_detalle
    WHERE pp.id_programacion = ?`, [result.insertId])

  return { ok: true, turno }
}

export const create = async (req, res) => {
  try {
    const resultado = await crearTurnoInterno(req.body)
    if (!resultado.ok) return res.status(resultado.status).json({ message: resultado.message })
    res.status(201).json(resultado.turno)
  } catch (err) {
    responderError(res, err, 'programacion.create', 'Error al crear programación')
  }
}

// GET /plantilla — plantilla .xlsx para cargar varios turnos a la vez, con
// hojas de referencia de operarios/máquinas vigentes para reducir errores.
export const getPlantilla = async (_req, res) => {
  try {
    const workbook = new ExcelJS.Workbook()

    const hoja = workbook.addWorksheet('Programación')
    hoja.columns = [
      { header: 'Fecha', key: 'Fecha', width: 14 },
      { header: 'Operario', key: 'Operario', width: 22 },
      { header: 'Maquina', key: 'Maquina', width: 14 },
      { header: 'Proyecto', key: 'Proyecto', width: 32 },
      { header: 'Item', key: 'Item', width: 26 },
      { header: 'Fase', key: 'Fase', width: 22 },
      { header: 'TiempoEstimado', key: 'TiempoEstimado', width: 16 },
      { header: 'Observaciones', key: 'Observaciones', width: 32 },
    ]
    hoja.getRow(1).font = { bold: true }
    hoja.addRow({
      Fecha: hoyISO(),
      Operario: 'Nombre o código del operario (ver hoja Operarios)',
      Maquina: 'Código de la máquina (ver hoja Maquinas)',
      Proyecto: '',
      Item: '',
      Fase: '',
      TiempoEstimado: 480,
      Observaciones: 'Fila de ejemplo — bórrala antes de importar',
    })

    const ctx = await cargarContexto()

    const hojaOperarios = workbook.addWorksheet('Operarios')
    hojaOperarios.columns = [{ header: 'Codigo', key: 'c', width: 14 }, { header: 'Nombre', key: 'n', width: 28 }]
    hojaOperarios.getRow(1).font = { bold: true }
    ctx.operarios.forEach(o => hojaOperarios.addRow({ c: o.codigo_empleado, n: o.nombre }))

    const hojaMaquinas = workbook.addWorksheet('Maquinas')
    hojaMaquinas.columns = [{ header: 'Codigo', key: 'c', width: 14 }, { header: 'Nombre', key: 'n', width: 28 }]
    hojaMaquinas.getRow(1).font = { bold: true }
    ctx.maquinas.forEach(m => hojaMaquinas.addRow({ c: m.codigo, n: m.nombre }))

    const buffer = await workbook.xlsx.writeBuffer()
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', 'attachment; filename="plantilla_programacion.xlsx"')
    res.send(Buffer.from(buffer))
  } catch (err) {
    responderError(res, err, 'programacion.getPlantilla', 'Error al generar la plantilla')
  }
}

// POST /importar — crea varios turnos a partir de un .xlsx/.csv (campo "archivo").
// Reusa crearTurnoInterno fila por fila (secuencial) para que las mismas reglas
// de disponibilidad/fecha/fase apliquen, incluso entre filas del propio archivo.
export const importar = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Debes adjuntar un archivo .xlsx o .csv' })
  }
  try {
    const { filas } = await leerFilas(req.file.buffer, req.file.originalname)
    if (filas.length === 0) {
      return res.status(400).json({ message: 'El archivo no tiene filas con datos para importar' })
    }

    const ctx = await cargarContexto()
    const fasesCache = new Map()
    const errores = []
    let creados = 0

    for (const row of filas) {
      const { payload, error } = await resolverFila(row, ctx, fasesCache)
      if (error) { errores.push({ fila: row.__fila, motivo: error }); continue }

      const resultado = await crearTurnoInterno(payload)
      if (!resultado.ok) { errores.push({ fila: row.__fila, motivo: resultado.message }); continue }
      creados++
    }

    res.json({ total: filas.length, creados, errores })
  } catch (err) {
    errorImportacion(res, err, 'programacion.importar')
  }
}

// Errores de la importación: los de formato del archivo (ErrorApp) se muestran tal
// cual; los de la base van al manejo central (500 sin detalles); cualquier otro es
// el lector de Excel/CSV que no pudo abrir el archivo.
const errorImportacion = (res, err, contexto) => {
  if (err instanceof ErrorApp || err?.sqlMessage) return responderError(res, err, contexto, 'Error al importar la programación')
  console.error(`[${contexto}]`, err)
  res.status(400).json({ message: 'No se pudo leer el archivo. Verifica que sea un .xlsx o .csv válido.' })
}

// POST /importar/preview — dry-run: parsea y valida el archivo (misma lógica
// que `importar`, incluyendo disponibilidad) pero no crea nada. Además del
// chequeo contra la BD, lleva un registro simulado de lo que "iría quedando
// ocupado" fila a fila dentro del propio archivo — la BD sola no detecta que
// dos filas del mismo archivo reserven el mismo operario/máquina el mismo día,
// porque ninguna de las dos existe todavía.
export const previsualizarImportar = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Debes adjuntar un archivo .xlsx o .csv' })
  }
  try {
    const { filas } = await leerFilas(req.file.buffer, req.file.originalname)
    if (filas.length === 0) {
      return res.status(400).json({ message: 'El archivo no tiene filas con datos para importar' })
    }

    const ctx = await cargarContexto()
    const fasesCache = new Map()
    const simulado = crearRegistroSimulado()
    const resultado = []

    for (const row of filas) {
      const valores = valoresParaMostrar(row)
      const { payload, error } = await resolverFila(row, ctx, fasesCache)
      if (error) { resultado.push({ fila: row.__fila, valores, estado: 'error', motivo: error }); continue }

      if (estaOcupadoSimulado(simulado, 'operarios', payload.id_operario, payload.fecha)) {
        resultado.push({ fila: row.__fila, valores, estado: 'error', motivo: 'El operario ya está asignado ese día en otra fila de este archivo' })
        continue
      }
      if (estaOcupadoSimulado(simulado, 'maquinas', payload.id_maquina, payload.fecha)) {
        resultado.push({ fila: row.__fila, valores, estado: 'error', motivo: 'La máquina ya está reservada ese día en otra fila de este archivo' })
        continue
      }

      const validacion = await validarTurnoInterno(payload)
      if (!validacion.ok) { resultado.push({ fila: row.__fila, valores, estado: 'error', motivo: validacion.message }); continue }

      marcarOcupadoSimulado(simulado, 'operarios', payload.id_operario, payload.fecha)
      marcarOcupadoSimulado(simulado, 'maquinas', payload.id_maquina, payload.fecha)
      resultado.push({ fila: row.__fila, valores, estado: 'ok', motivo: null })
    }

    res.json({
      columnas: COLUMNAS_PLANTILLA,
      filas: resultado,
      total: resultado.length,
      validas: resultado.filter(r => r.estado === 'ok').length,
    })
  } catch (err) {
    errorImportacion(res, err, 'programacion.previsualizarImportar')
  }
}

// PUT /:id — edita un turno que aún no inició (fecha, operario, máquina,
// proyecto/fase, tiempo estimado, observaciones). Una vez en_proceso o
// completado, ya no se puede reprogramar: solo estado/avance.
export const update = async (req, res) => {
  const { id } = req.params
  const { fecha, id_operario, id_maquina, id_proyecto, id_fase_proyecto, tiempo_estimado, observaciones } = req.body
  if (!fecha || !id_operario) {
    return res.status(400).json({ message: 'Fecha y operario son requeridos' })
  }
  if (id_proyecto && !id_fase_proyecto) {
    return res.status(400).json({ message: 'Selecciona la fase específica del proyecto' })
  }
  try {
    const [[actual]] = await pool.query(
      'SELECT estado, fecha, id_fase_proyecto FROM programacion_planta WHERE id_programacion=?', [id])
    if (!actual) return res.status(404).json({ message: 'Registro no encontrado' })
    if (actual.estado !== 'programado') {
      return res.status(409).json({ message: 'Solo se puede editar una actividad que aún no ha iniciado' })
    }

    // "No puede ser pasada" solo se exige si la fecha realmente cambió: no debe
    // bloquear la edición de otros campos de un turno cuya fecha ya quedó atrás.
    const fechaCambio = fechaColumnaISO(actual.fecha) !== fecha
    if (fechaCambio && esFechaPasada(fecha)) {
      return res.status(400).json({ message: 'No se puede programar una actividad en una fecha pasada' })
    }

    // Equipo opcional y de la categoría de la fase — igual que al crear (ver validarTurnoInterno).
    let categoria = null
    if (id_fase_proyecto) {
      const [[fase]] = await pool.query(`
        SELECT fp.estado, fe.requiere_turno, fe.categoria_equipo
        FROM fases_proyecto fp JOIN fases_estandar fe ON fp.id_fase_estandar = fe.id_fase_estandar
        WHERE fp.id_fase_proyecto = ?`, [id_fase_proyecto])
      if (!fase) return res.status(404).json({ message: 'La fase indicada no existe' })
      if (!fase.requiere_turno) {
        return res.status(400).json({ message: 'Esa fase no se programa desde Programación de planta' })
      }
      if (fase.estado === 'completada') {
        return res.status(409).json({ message: 'Esa fase ya está completada; no admite nuevas actividades' })
      }
      categoria = fase.categoria_equipo
    }

    const [[operarioOcupado]] = await pool.query(
      `SELECT 1 FROM programacion_planta
       WHERE id_operario=? AND id_programacion!=?
         AND (estado='en_proceso' OR (fecha=? AND estado IN ('programado','en_proceso'))) LIMIT 1`,
      [id_operario, id, fecha])
    if (operarioOcupado) {
      return res.status(409).json({ message: 'El operario ya tiene una actividad asignada ese día' })
    }

    if (id_maquina) {
      const problema = await verificarEquipo(pool, { id_maquina, categoria })
      if (problema) return res.status(problema.status).json({ message: problema.message })
      const [[maquinaOcupada]] = await pool.query(
        `SELECT 1 FROM programacion_planta
         WHERE id_maquina=? AND id_programacion!=?
           AND (estado='en_proceso' OR (fecha=? AND estado IN ('programado','en_proceso'))) LIMIT 1`,
        [id_maquina, id, fecha])
      if (maquinaOcupada) {
        return res.status(409).json({ message: 'La máquina ya está reservada ese día en otra actividad' })
      }
    }

    await pool.query(
      `UPDATE programacion_planta SET fecha=?, id_operario=?, id_maquina=?, id_proyecto=?,
       id_fase_proyecto=?, tiempo_estimado=?, observaciones=? WHERE id_programacion=?`,
      [fecha, id_operario, id_maquina || null, id_proyecto || null,
       id_fase_proyecto || null, tiempo_estimado || 480, observaciones || null, id])

    // Recalcula ambas fases si el turno cambió de fase (o se desvinculó de una)
    if (actual.id_fase_proyecto && actual.id_fase_proyecto !== id_fase_proyecto) {
      await recomputeFase(actual.id_fase_proyecto)
    }
    if (id_fase_proyecto) await recomputeFase(id_fase_proyecto)

    const [[row]] = await pool.query(`
      SELECT pp.*, u.nombre AS operario, m.nombre AS maquina, m.codigo AS maquina_codigo,
             pr.nombre AS proyecto, fe.nombre AS fase_nombre,
             dp.producto AS item_producto
      FROM programacion_planta pp
      LEFT JOIN usuarios       u  ON pp.id_operario      = u.id_usuario
      LEFT JOIN maquinaria     m  ON pp.id_maquina       = m.id_maquina
      LEFT JOIN proyectos      pr ON pp.id_proyecto      = pr.id_proyecto
      LEFT JOIN fases_proyecto fp ON pp.id_fase_proyecto = fp.id_fase_proyecto
      LEFT JOIN fases_estandar fe ON fp.id_fase_estandar = fe.id_fase_estandar
      LEFT JOIN detalle_pedido dp ON fp.id_detalle_pedido = dp.id_detalle
      WHERE pp.id_programacion = ?`, [id])

    res.json(row)
  } catch (err) {
    responderError(res, err, 'programacion.update', 'Error al actualizar programación')
  }
}

const ESTADOS_TURNO = ['programado', 'en_proceso', 'completado', 'cancelado']

const minutosEntre = (inicio, fin) => Math.round((fin.getTime() - inicio.getTime()) / 60000)

// Actividad con la regla de equipo de su fase (la usan updateEstado y getEquipos)
const actividadConFase = (db, id, bloquear = false) => db.query(
  `SELECT pp.fecha, pp.estado, pp.id_fase_proyecto, pp.id_operario, pp.id_maquina, pp.hora_inicio,
          fe.categoria_equipo
   FROM programacion_planta pp
   LEFT JOIN fases_proyecto fp ON fp.id_fase_proyecto = pp.id_fase_proyecto
   LEFT JOIN fases_estandar fe ON fe.id_fase_estandar = fp.id_fase_estandar
   WHERE pp.id_programacion = ?${bloquear ? ' FOR UPDATE' : ''}`, [id])

// Equipo ocupado: en uso en otra actividad ahora mismo o reservado ese día en otra
const EQUIPO_OCUPADO = `SELECT 1 FROM programacion_planta
   WHERE id_maquina=? AND id_programacion!=?
     AND (estado='en_proceso' OR (fecha=? AND estado IN ('programado','en_proceso'))) LIMIT 1`

export const updateEstado = async (req, res) => {
  const { estado, tiempo_real, id_maquina } = req.body
  const { id } = req.params
  if (!ESTADOS_TURNO.includes(estado)) {
    return res.status(400).json({ message: 'Estado no válido' })
  }
  // Al iniciar se usa una transacción: el equipo elegido se bloquea (FOR UPDATE)
  // hasta guardar, así dos personas no pueden tomar el mismo equipo a la vez.
  const conn = estado === 'en_proceso' ? await pool.getConnection() : null
  const db = conn || pool
  try {
    if (conn) await conn.beginTransaction()
    const [[prog]] = await actividadConFase(db, id, Boolean(conn))
    if (!prog) {
      if (conn) await conn.rollback()
      return res.status(404).json({ message: 'Registro no encontrado' })
    }

    // Equipo con el que queda la actividad: el que elige el operario al iniciar
    // (id_maquina en el cuerpo) o, si no envía ninguno, el que sugirió la coordinación.
    let equipo = prog.id_maquina
    if (estado === 'en_proceso') {
      const [[operarioOcupado]] = await db.query(
        `SELECT 1 FROM programacion_planta
         WHERE id_operario=? AND estado='en_proceso' AND id_programacion!=? LIMIT 1`,
        [prog.id_operario, id])
      if (operarioOcupado) throw new ErrorApp(409, 'El operario ya tiene otra actividad en curso')

      if (id_maquina !== undefined) equipo = id_maquina ? Number(id_maquina) : null
      const regla = reglaEquipo(prog.id_fase_proyecto ? prog : null)
      if (regla.requerido && !equipo) {
        throw new ErrorApp(400, 'Elige la máquina o herramienta que vas a usar para iniciar la actividad')
      }
      if (equipo) {
        const problema = await verificarEquipo(db, { id_maquina: equipo, categoria: regla.categoria, bloquear: true })
        if (problema) throw new ErrorApp(problema.status, problema.message)
        const [[ocupado]] = await db.query(EQUIPO_OCUPADO, [equipo, id, fechaColumnaISO(prog.fecha)])
        if (ocupado) throw new ErrorApp(409, 'Ese equipo ya está en uso o reservado hoy para otra actividad')
      }
    }

    // Las horas las fija el servidor al cambiar de estado. Se usa un Date de Node
    // (no NOW() de MySQL) para no depender de la zona horaria del motor.
    const ahora = new Date()
    const horas = {
      programado: { hora_inicio: null, hora_fin: null, tiempo_real: null },
      en_proceso: { hora_inicio: prog.hora_inicio || ahora, hora_fin: null, tiempo_real: null },
      cancelado:  { hora_inicio: prog.hora_inicio, hora_fin: ahora, tiempo_real: null },
      // El tiempo real se calcula con las horas registradas; el valor enviado por
      // el cliente solo se usa si la actividad nunca se inició (no hay hora_inicio).
      completado: {
        hora_inicio: prog.hora_inicio,
        hora_fin: ahora,
        tiempo_real: prog.hora_inicio ? minutosEntre(prog.hora_inicio, ahora) : (Number(tiempo_real) || null),
      },
    }[estado]

    const porcentaje_avance = estado === 'completado' ? 100 : undefined
    await db.query(
      porcentaje_avance !== undefined
        ? `UPDATE programacion_planta SET estado=?, hora_inicio=?, hora_fin=?, tiempo_real=?, porcentaje_avance=? WHERE id_programacion=?`
        : `UPDATE programacion_planta SET estado=?, hora_inicio=?, hora_fin=?, tiempo_real=?, id_maquina=? WHERE id_programacion=?`,
      porcentaje_avance !== undefined
        ? [estado, horas.hora_inicio, horas.hora_fin, horas.tiempo_real, porcentaje_avance, id]
        : [estado, horas.hora_inicio, horas.hora_fin, horas.tiempo_real, equipo, id])
    if (conn) await conn.commit()

    if (prog.id_fase_proyecto) await recomputeFase(prog.id_fase_proyecto)

    res.json({ message: 'Estado actualizado', id_maquina: equipo })
  } catch (err) {
    if (conn) { try { await conn.rollback() } catch { /* la conexión ya falló; se responde el error original */ } }
    responderError(res, err, 'programacion.updateEstado', 'Error al actualizar estado')
  } finally {
    conn?.release()
  }
}

// GET /:id/equipos — equipos que el operario puede elegir al iniciar: los de la
// categoría de la fase, con su disponibilidad y el motivo si no se pueden usar.
export const getEquipos = async (req, res) => {
  try {
    const [[prog]] = await actividadConFase(pool, req.params.id)
    if (!prog) return res.status(404).json({ message: 'Registro no encontrado' })
    const regla = reglaEquipo(prog.id_fase_proyecto ? prog : null)
    const [maquinas] = await pool.query(
      `SELECT m.id_maquina, m.codigo, m.nombre, m.categoria, m.estado, m.ubicacion,
              (SELECT pp.estado FROM programacion_planta pp
               WHERE pp.id_maquina = m.id_maquina AND pp.id_programacion != ?
                 AND (pp.estado = 'en_proceso' OR (pp.fecha = ? AND pp.estado = 'programado'))
               ORDER BY FIELD(pp.estado, 'en_proceso', 'programado') LIMIT 1) AS ocupado_por
       FROM maquinaria m
       WHERE m.estado <> 'dado_de_baja'${regla.categoria ? ' AND m.categoria = ?' : ''}
       ORDER BY m.nombre`,
      [req.params.id, fechaColumnaISO(prog.fecha), ...(regla.categoria ? [regla.categoria] : [])])
    const equipos = maquinas.map(({ ocupado_por, ...m }) => {
      const motivo = !ESTADOS_EQUIPO_USABLE.includes(m.estado) ? `Está ${ESTADO_EQUIPO_TEXTO[m.estado] || m.estado}`
        : ocupado_por === 'en_proceso' ? 'En uso en otra actividad'
        : ocupado_por === 'programado' ? 'Reservado hoy para otra actividad'
        : null
      return { ...m, disponible: !motivo, motivo }
    })
    res.json({ requerido: regla.requerido, categoria: regla.categoria, sugerido: prog.id_maquina, equipos })
  } catch (err) {
    responderError(res, err, 'programacion.getEquipos', 'Error al consultar los equipos')
  }
}

// PATCH /:id/tiempos — corrige las horas de una actividad completada. El motivo es
// obligatorio y cada corrección queda en correcciones_tiempo con el valor anterior,
// el nuevo y quién la hizo.
export const corregirTiempos = async (req, res) => {
  const { id } = req.params
  const motivo = req.body.motivo?.trim()
  const inicio = new Date(req.body.hora_inicio)
  const fin    = new Date(req.body.hora_fin)

  if (!motivo) return res.status(400).json({ message: 'El motivo de la corrección es requerido' })
  if (isNaN(inicio) || isNaN(fin)) return res.status(400).json({ message: 'Las horas de inicio y fin son requeridas' })
  if (fin <= inicio) return res.status(400).json({ message: 'La hora de fin debe ser posterior a la de inicio' })
  if (fin > new Date()) return res.status(400).json({ message: 'La hora de fin no puede estar en el futuro' })

  const conn = await pool.getConnection()
  try {
    const [[prog]] = await conn.query(
      'SELECT estado, id_operario, hora_inicio, hora_fin, tiempo_real FROM programacion_planta WHERE id_programacion=?', [id])
    if (!prog) return res.status(404).json({ message: 'Registro no encontrado' })
    if (prog.estado !== 'completado') {
      return res.status(400).json({ message: 'Solo se pueden corregir los tiempos de una actividad completada' })
    }

    if (prog.id_operario) {
      const [[solapada]] = await conn.query(
        `SELECT id_programacion FROM programacion_planta
         WHERE id_operario=? AND id_programacion!=? AND estado!='cancelado'
           AND hora_inicio IS NOT NULL AND hora_inicio < ? AND COALESCE(hora_fin, ?) > ?
         LIMIT 1`,
        [prog.id_operario, id, fin, new Date(), inicio])
      if (solapada) {
        return res.status(409).json({ message: 'Esas horas se cruzan con otra actividad del mismo operario' })
      }
    }

    const tiempo_real = minutosEntre(inicio, fin)
    await conn.beginTransaction()
    await conn.query(
      'UPDATE programacion_planta SET hora_inicio=?, hora_fin=?, tiempo_real=? WHERE id_programacion=?',
      [inicio, fin, tiempo_real, id])
    await conn.query(
      `INSERT INTO correcciones_tiempo
       (id_programacion, hora_inicio_anterior, hora_fin_anterior, tiempo_real_anterior,
        hora_inicio_nueva, hora_fin_nueva, tiempo_real_nuevo, motivo, corregido_por)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [id, prog.hora_inicio, prog.hora_fin, prog.tiempo_real, inicio, fin, tiempo_real, motivo, req.user.id])
    await conn.commit()
    res.json({ message: 'Tiempos corregidos', tiempo_real })
  } catch (err) {
    await conn.rollback()
    responderError(res, err, 'programacion.corregirTiempos', 'Error al corregir los tiempos')
  } finally {
    conn.release()
  }
}

export const getCorrecciones = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.*, u.nombre AS corregido_por_nombre
       FROM correcciones_tiempo c
       LEFT JOIN usuarios u ON u.id_usuario = c.corregido_por
       WHERE c.id_programacion = ?
       ORDER BY c.corregido_en DESC`, [req.params.id])
    res.json(rows)
  } catch (err) {
    responderError(res, err, 'programacion.getCorrecciones', 'Error al obtener las correcciones')
  }
}

// PATCH /:id/avance — solo mientras el turno está en_proceso; 100% se reserva para "Completar"
export const updateAvance = async (req, res) => {
  const { id } = req.params
  const porcentaje_avance = Math.max(0, Math.min(99, Number(req.body.porcentaje_avance) || 0))

  try {
    const [[prog]] = await pool.query(
      'SELECT estado, id_fase_proyecto FROM programacion_planta WHERE id_programacion=?', [id])
    if (!prog) return res.status(404).json({ message: 'Registro no encontrado' })
    if (prog.estado !== 'en_proceso') {
      return res.status(400).json({ message: 'Solo se puede ajustar el avance de una actividad en proceso' })
    }

    await pool.query(
      'UPDATE programacion_planta SET porcentaje_avance=? WHERE id_programacion=?',
      [porcentaje_avance, id])

    if (prog.id_fase_proyecto) await recomputeFase(prog.id_fase_proyecto)

    res.json({ message: 'Avance actualizado', porcentaje_avance })
  } catch (err) {
    responderError(res, err, 'programacion.updateAvance', 'Error al actualizar avance')
  }
}

export const remove = async (req, res) => {
  try {
    const [[prog]] = await pool.query(
      'SELECT id_fase_proyecto FROM programacion_planta WHERE id_programacion=?', [req.params.id])

    const [result] = await pool.query(
      'DELETE FROM programacion_planta WHERE id_programacion=?', [req.params.id])
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Registro no encontrado' })

    if (prog?.id_fase_proyecto) await recomputeFase(prog.id_fase_proyecto)

    res.json({ message: 'Registro eliminado' })
  } catch (err) {
    responderError(res, err, 'programacion.remove', 'Error al eliminar')
  }
}
