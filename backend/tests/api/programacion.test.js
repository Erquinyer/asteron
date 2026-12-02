import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { firmarToken } from '../../src/utils/token.js'

// Capa API — ángulo: el recurso principal del módulo Programación, con
// toda su regla de negocio (validarTurnoInterno/crearTurnoInterno), la
// más densa del backend y la única sin ningún test todavía. BD aislada
// con un pool simulado (vi.mock): no necesita Docker ni MySQL real.
vi.mock('../../src/config/db.js', () => ({ default: { query: vi.fn(), getConnection: vi.fn() } }))

// No depende de .env: en CI no existe, así que el secreto se fija aquí
// (mismo patrón que auth.controller.test.js y seguridad-y-errores.test.js).
process.env.JWT_SECRET = 'secreto-de-pruebas'

const { default: app }  = await import('../../src/app.js')
const { default: pool } = await import('../../src/config/db.js')

const tokenPlantScheduler = () => firmarToken(
  { id: 1, correo: 'coordinador@macromet.com.co', rol: 'Coordinador de Planta' }
)

const mañana = () => {
  const d = new Date(); d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

describe('POST /api/programacion — crea un turno (validarTurnoInterno)', () => {
  // Toda escritura pasa primero por requireAccion('programacion', ...): la primera consulta
  // es el permiso del rol (acciones_modulo). Las respuestas simuladas de cada test van después.
  beforeEach(() => {
    vi.resetAllMocks()
    pool.query.mockResolvedValueOnce([[{ permitido: 1 }]])
  })

  it('400 si falta fecha o id_operario', async () => {
    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ id_operario: 5 }) // sin fecha

    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/fecha y operario/i)
    // Solo se consultó el permiso: la validación corta antes de tocar los datos
    expect(pool.query).toHaveBeenCalledOnce()
    expect(pool.query.mock.calls[0][0]).toContain('acciones_modulo')
  })

  it('400 si la fecha es anterior a hoy (no-backdating)', async () => {
    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: '2020-01-01', id_operario: 5 })

    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/fecha pasada/i)
  })

  it('400 si hay id_proyecto pero no se indica la fase específica', async () => {
    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 5, id_proyecto: 3 })

    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/fase específica/i)
  })

  it('404 si la fase indicada no existe', async () => {
    pool.query.mockResolvedValueOnce([[undefined]]) // SELECT fase

    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 5, id_proyecto: 3, id_fase_proyecto: 99 })

    expect(res.status).toBe(404)
  })

  it('400 si la fase no requiere turno (ej. Diseño o Compra de materiales)', async () => {
    pool.query.mockResolvedValueOnce([[{ estado: 'pendiente', requiere_turno: 0, categoria_equipo: null }]])

    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 5, id_proyecto: 3, id_fase_proyecto: 7 })

    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/no se programa desde Programación/i)
  })

  it('409 si la fase ya está completada', async () => {
    pool.query.mockResolvedValueOnce([[{ estado: 'completada', requiere_turno: 1, categoria_equipo: 'equipo_mig' }]])

    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 5, id_proyecto: 3, id_fase_proyecto: 7 })

    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/ya está completada/i)
  })

  it('201 sin id_maquina aunque la fase use equipo: lo elige el operario al iniciar', async () => {
    pool.query
      .mockResolvedValueOnce([[{ estado: 'pendiente', requiere_turno: 1, categoria_equipo: 'equipo_mig' }]]) // fase
      .mockResolvedValueOnce([[undefined]])          // operario libre
      .mockResolvedValueOnce([{ insertId: 43 }])     // INSERT
      .mockResolvedValueOnce([[]])                   // recomputeFase: turnos de la fase
      .mockResolvedValueOnce([[{ id_programacion: 43, id_maquina: null }]]) // SELECT final

    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 5, id_proyecto: 3, id_fase_proyecto: 7 }) // sin id_maquina

    expect(res.status).toBe(201)
    const insert = pool.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO programacion_planta'))
    expect(insert[0]).not.toContain('id_maquina') // los equipos van aparte (programacion_equipos), al iniciar
  })

  it.each([
    ['al crear', 'post', '/api/programacion'],
    ['al editar', 'put', '/api/programacion/1'],
  ])('400 si se envía un equipo %s: lo elige el operario al iniciar', async (_caso, metodo, ruta) => {
    const res = await request(app)[metodo](ruta)
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 5, id_maquina: 10 })

    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/lo elige el operario al iniciar/)
    // Solo se consultó el permiso: no se tocan los datos
    expect(pool.query).toHaveBeenCalledOnce()
  })

  it('409 si el operario ya tiene una actividad asignada ese día', async () => {
    pool.query.mockResolvedValueOnce([[{ estado: 'programado' }]]) // operario ocupado ese día

    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 5 })

    expect(res.status).toBe(409)
    expect(res.body.message).toBe('El operario ya tiene una actividad asignada ese día')
  })

  it('409 con otro mensaje si el operario tiene una actividad en curso (de cualquier fecha)', async () => {
    pool.query.mockResolvedValueOnce([[{ estado: 'en_proceso' }]]) // operario con una actividad en curso

    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 5 })

    expect(res.status).toBe(409)
    expect(res.body.message).toBe('El operario tiene una actividad en curso; debe terminarla antes de programarle otra')
  })

  it('201 caso feliz: crea el turno cuando no hay conflictos', async () => {
    pool.query
      .mockResolvedValueOnce([[undefined]])                 // operario libre
      .mockResolvedValueOnce([{ insertId: 42 }])             // INSERT
      .mockResolvedValueOnce([[{ id_programacion: 42, estado: 'programado' }]]) // SELECT final

    const res = await request(app)
      .post('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 5 })

    expect(res.status).toBe(201)
    expect(res.body).toEqual({ id_programacion: 42, estado: 'programado' })
  })
})

describe('PUT /api/programacion/:id — regla "la fecha solo se revalida si cambió"', () => {
  // Toda escritura pasa primero por requireAccion('programacion', ...): la primera consulta
  // es el permiso del rol (acciones_modulo). Las respuestas simuladas de cada test van después.
  beforeEach(() => {
    vi.resetAllMocks()
    pool.query.mockResolvedValueOnce([[{ permitido: 1 }]])
  })

  it('200: no bloquea editar otros campos de un turno cuya fecha ya quedó en el pasado, si la fecha no cambia', async () => {
    const fechaAntigua = new Date('2020-01-01T00:00:00')
    pool.query
      .mockResolvedValueOnce([[{ estado: 'programado', fecha: fechaAntigua, id_fase_proyecto: null }]]) // SELECT actual
      .mockResolvedValueOnce([[undefined]]) // operario libre
      .mockResolvedValueOnce([{ affectedRows: 1 }])          // UPDATE
      .mockResolvedValueOnce([[{ id_programacion: 1, observaciones: 'actualizado' }]]) // SELECT final

    const res = await request(app)
      .put('/api/programacion/1')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      // Misma fecha que ya tenía guardada (2020-01-01, en el pasado) — solo cambia observaciones.
      .send({ fecha: '2020-01-01', id_operario: 5, observaciones: 'actualizado' })

    expect(res.status).toBe(200)
  })

  it('400: si la fecha SÍ cambia a una fecha pasada, lo rechaza', async () => {
    const fechaAnterior = new Date('2026-01-01T00:00:00')
    pool.query.mockResolvedValueOnce([[{ estado: 'programado', fecha: fechaAnterior, id_fase_proyecto: null }]])

    const res = await request(app)
      .put('/api/programacion/1')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: '2020-01-01', id_operario: 5 }) // cambia a una fecha distinta y pasada

    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/fecha pasada/i)
  })

  it('409: al reasignar a un operario con una actividad en curso, explica que debe terminarla', async () => {
    pool.query
      .mockResolvedValueOnce([[{ estado: 'programado', fecha: new Date(`${mañana()}T00:00:00`), id_fase_proyecto: null }]]) // SELECT actual
      .mockResolvedValueOnce([[{ estado: 'en_proceso' }]]) // el nuevo operario tiene una en curso

    const res = await request(app)
      .put('/api/programacion/1')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ fecha: mañana(), id_operario: 8 })

    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/actividad en curso; debe terminarla/)
  })
})

describe('GET /api/programacion — filtros de la vista', () => {
  // La primera consulta es el permiso de lectura (roles_permisos); se responde
  // por texto de SQL para que el orden de las consultas no importe.
  beforeEach(() => {
    vi.resetAllMocks()
    pool.query.mockImplementation(async (sql) =>
      sql.includes('roles_permisos') ? [[{ permitido: 1 }]] : [[]])
  })
  const consultaTurnos = () => pool.query.mock.calls.find(([sql]) => sql.includes('FROM programacion_planta'))

  it('sin parámetros filtra por el día de hoy', async () => {
    const res = await request(app).get('/api/programacion')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)

    expect(res.status).toBe(200)
    const [sql, valores] = consultaTurnos()
    expect(sql).toContain('pp.fecha BETWEEN ? AND ?')
    expect(valores).toHaveLength(2)
  })

  it('?pendientes=1 trae lo programado o en curso de cualquier fecha', async () => {
    const res = await request(app).get('/api/programacion?pendientes=1')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)

    expect(res.status).toBe(200)
    const [sql, valores] = consultaTurnos()
    expect(sql).not.toContain('pp.fecha BETWEEN')
    expect(sql).toContain("pp.estado IN ('programado','en_proceso')")
    expect(valores).toEqual([])
  })

  it('?proyecto=X trae los turnos de ese proyecto de cualquier fecha', async () => {
    const res = await request(app).get('/api/programacion?proyecto=7')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)

    expect(res.status).toBe(200)
    const [sql, valores] = consultaTurnos()
    expect(sql).not.toContain('pp.fecha BETWEEN')
    expect(sql).toContain('pp.id_proyecto = ?')
    expect(valores).toEqual([7])
  })

  it('?proyecto=X con un rango respeta las fechas', async () => {
    await request(app).get('/api/programacion?proyecto=7&desde=2026-10-01&hasta=2026-10-31')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)

    expect(consultaTurnos()[1]).toEqual(['2026-10-01', '2026-10-31', 7])
  })
})

describe('PATCH /api/programacion/:id/estado — el operario inicia y completa SUS actividades', () => {
  const tokenOperario = (id = 5) => firmarToken({ id, correo: 'soldador1@macromet.com.co', rol: 'Operario' })
  // Responde cada consulta según un fragmento de su SQL
  const responder = (reglas) => async (sql) => (reglas.find(([f]) => sql.includes(f)) || [null, [[]]])[1]
  const turno = (extra) => ['SELECT id_operario, estado FROM programacion_planta', [[{ id_operario: 5, estado: 'programado', ...extra }]]]

  beforeEach(() => {
    vi.resetAllMocks()
    const conn = { query: (...a) => pool.query(...a), beginTransaction: vi.fn(), commit: vi.fn(), rollback: vi.fn(), release: vi.fn() }
    pool.getConnection.mockResolvedValue(conn)
  })

  it('200: el operario inicia su actividad eligiendo varias herramientas', async () => {
    pool.query.mockImplementation(responder([
      turno(),
      ['pp.id_operario, pp.hora_inicio', [[{ fecha: new Date(), id_fase_proyecto: null, id_operario: 5, hora_inicio: null }]]],
      ['WHERE id_maquina IN', [[
        { id_maquina: 22, nombre: 'Soldadora MIG', categoria: 'equipo_mig', estado: 'activa' },
        { id_maquina: 31, nombre: 'Pulidora', categoria: 'herramienta_electrica', estado: 'activa' },
      ]]],
    ]))

    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ estado: 'en_proceso', id_maquinas: [22, 31] })

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ message: 'Estado actualizado', id_maquinas: [22, 31] })
  })

  it('403 si el operario intenta iniciar la actividad de otra persona', async () => {
    pool.query.mockImplementation(responder([turno({ id_operario: 8 })]))

    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ estado: 'en_proceso', id_maquina: 22 })

    expect(res.status).toBe(403)
    expect(res.body.message).toMatch(/tus propias actividades/)
  })

  it('409 si el operario intenta iniciar una actividad que ya no está programada', async () => {
    pool.query.mockImplementation(responder([turno({ estado: 'completado' })]))

    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ estado: 'en_proceso' })

    expect(res.status).toBe(409)
  })

  it('409 si el operario intenta completar una actividad que no ha iniciado', async () => {
    pool.query.mockImplementation(responder([turno({ estado: 'programado' })]))

    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ estado: 'completado', tiempo_real: 999 })

    expect(res.status).toBe(409)
    expect(res.body.message).toMatch(/ya inició/)
  })

  it.each(['cancelado', 'programado'])('403: el operario no puede pasar una actividad a "%s"', async (estado) => {
    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ estado })

    expect(res.status).toBe(403)
    expect(pool.query).not.toHaveBeenCalled()
  })
})

describe('PATCH /api/programacion/:id/avance — el operario ajusta el avance de SUS actividades (SC-04)', () => {
  const tokenOperario = (id = 5) => firmarToken({ id, correo: 'soldador1@macromet.com.co', rol: 'Operario' })
  const responder = (reglas) => async (sql) => (reglas.find(([f]) => sql.includes(f)) || [null, [[]]])[1]
  const duenoDelTurno = (id_operario) => ['SELECT id_operario FROM programacion_planta', [[{ id_operario }]]]
  const turnoEnCurso = ['SELECT estado, id_fase_proyecto FROM programacion_planta', [[{ estado: 'en_proceso', id_fase_proyecto: null }]]]
  const actualizacion = () => pool.query.mock.calls.find(([sql]) => sql.startsWith('UPDATE programacion_planta SET porcentaje_avance'))

  beforeEach(() => vi.resetAllMocks())

  it('200: el operario guarda el avance de su actividad en curso', async () => {
    pool.query.mockImplementation(responder([duenoDelTurno(5), turnoEnCurso]))

    const res = await request(app).patch('/api/programacion/50/avance')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ porcentaje_avance: 60 })

    expect(res.status).toBe(200)
    expect(res.body).toEqual({ message: 'Avance actualizado', porcentaje_avance: 60 })
    expect(actualizacion()[1]).toEqual([60, '50'])
  })

  it('403 si la actividad es de otro operario, sin tocar el avance', async () => {
    pool.query.mockImplementation(responder([duenoDelTurno(8), turnoEnCurso]))

    const res = await request(app).patch('/api/programacion/50/avance')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ porcentaje_avance: 60 })

    expect(res.status).toBe(403)
    expect(res.body.message).toMatch(/tus propias actividades/)
    expect(actualizacion()).toBeUndefined()
  })

  it('404 si la actividad no existe', async () => {
    pool.query.mockImplementation(responder([]))

    const res = await request(app).patch('/api/programacion/999/avance')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ porcentaje_avance: 60 })

    expect(res.status).toBe(404)
  })

  it('400 si su actividad todavía no está en curso', async () => {
    pool.query.mockImplementation(responder([
      duenoDelTurno(5),
      ['SELECT estado, id_fase_proyecto FROM programacion_planta', [[{ estado: 'programado', id_fase_proyecto: null }]]],
    ]))

    const res = await request(app).patch('/api/programacion/50/avance')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ porcentaje_avance: 60 })

    expect(res.status).toBe(400)
    expect(actualizacion()).toBeUndefined()
  })

  it('la coordinación sigue necesitando la acción "editar"', async () => {
    pool.query.mockImplementation(responder([['acciones_modulo', [[]]]]))

    const res = await request(app).patch('/api/programacion/50/avance')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`).send({ porcentaje_avance: 60 })

    expect(res.status).toBe(403)
    expect(pool.query.mock.calls.some(([sql]) => sql.includes('SELECT id_operario FROM programacion_planta'))).toBe(false)
  })
})

describe('SC-05 — acciones que la app guardó sin conexión', () => {
  const tokenOperario = (id = 5) => firmarToken({ id, correo: 'soldador1@macromet.com.co', rol: 'Operario' })
  const responder = (reglas) => async (sql) => (reglas.find(([f]) => sql.includes(f)) || [null, [[]]])[1]
  const ID = '3f2c1a9e-8b7d-4c6e-9f10-1a2b3c4d5e6f'
  const minutosAtras = (min) => new Date(Date.now() - min * 60000)
  const llamadas = (fragmento) => pool.query.mock.calls.filter(([sql]) => sql.includes(fragmento))
  const hoyLocal = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }

  beforeEach(() => {
    vi.resetAllMocks()
    const conn = { query: (...a) => pool.query(...a), beginTransaction: vi.fn(), commit: vi.fn(), rollback: vi.fn(), release: vi.fn() }
    pool.getConnection.mockResolvedValue(conn)
  })

  it('completar con la hora del celular: la usa, calcula el tiempo real y lo registra', async () => {
    const inicio = minutosAtras(50), fin = minutosAtras(5)
    pool.query.mockImplementation(responder([
      ['FROM sincronizaciones_actividad WHERE id_accion', [[]]],
      ['SELECT id_operario, estado FROM programacion_planta', [[{ id_operario: 5, estado: 'en_proceso' }]]],
      ['pp.id_operario, pp.hora_inicio', [[{ fecha: hoyLocal(), id_fase_proyecto: null, id_operario: 5, hora_inicio: inicio }]]],
    ]))

    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenOperario()}`)
      .send({ estado: 'completado', id_accion: ID, hora_dispositivo: fin.toISOString() })

    expect(res.status).toBe(200)
    expect(res.body.sincronizacion).toMatchObject({ ajustada: false, motivo: null })
    const [, valores] = llamadas('UPDATE programacion_planta SET estado')[0]
    expect(valores.slice(0, 4)).toEqual(['completado', inicio, fin, 45])
    const [, registro] = llamadas('INSERT INTO sincronizaciones_actividad')[0]
    expect(registro.slice(0, 3)).toEqual([ID, 50, 'completar'])
  })

  it('iniciar con una hora del celular en el futuro: usa la de llegada y la marca', async () => {
    pool.query.mockImplementation(responder([
      ['FROM sincronizaciones_actividad WHERE id_accion', [[]]],
      ['SELECT id_operario, estado FROM programacion_planta', [[{ id_operario: 5, estado: 'programado' }]]],
      // Control de calidad: fase sin categoría de equipo, se inicia sin herramientas
      ['pp.id_operario, pp.hora_inicio', [[{ fecha: hoyLocal(), id_fase_proyecto: 70, categoria_equipo: null, id_operario: 5, hora_inicio: null }]]],
    ]))

    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenOperario()}`)
      .send({ estado: 'en_proceso', id_accion: ID, hora_dispositivo: new Date(Date.now() + 10 * 60000).toISOString() })

    expect(res.status).toBe(200)
    expect(res.body.sincronizacion).toMatchObject({ ajustada: true, motivo: 'Hora del celular en el futuro' })
    const [, registro] = llamadas('INSERT INTO sincronizaciones_actividad')[0]
    expect(registro[6]).toBe(1) // ajustada
  })

  it('una acción reenviada no se aplica dos veces', async () => {
    pool.query.mockImplementation(responder([
      ['SELECT id_operario, estado FROM programacion_planta', [[{ id_operario: 5, estado: 'programado' }]]],
      ['FROM sincronizaciones_actividad WHERE id_accion', [[{ accion: 'iniciar', hora_aplicada: minutosAtras(30), ajustada: 0, motivo: null }]]],
    ]))

    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenOperario()}`)
      .send({ estado: 'en_proceso', id_accion: ID, hora_dispositivo: minutosAtras(30).toISOString() })

    expect(res.status).toBe(200)
    expect(res.body.sincronizacion).toMatchObject({ repetida: true, ajustada: false })
    expect(llamadas('UPDATE programacion_planta')).toHaveLength(0)
    expect(pool.getConnection).not.toHaveBeenCalled()
  })

  it('400: sin conexión solo se inicia o completa (no se cancela)', async () => {
    pool.query.mockImplementation(responder([['acciones_modulo', [[{ permitido: 1 }]]]]))

    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenPlantScheduler()}`)
      .send({ estado: 'cancelado', id_accion: ID })

    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Sin conexión solo se puede iniciar o completar')
    expect(llamadas('UPDATE programacion_planta')).toHaveLength(0)
  })

  it('400: hora_dispositivo sin id_accion', async () => {
    pool.query.mockImplementation(responder([
      ['SELECT id_operario, estado FROM programacion_planta', [[{ id_operario: 5, estado: 'programado' }]]],
    ]))
    const res = await request(app).patch('/api/programacion/50/estado')
      .set('Authorization', `Bearer ${tokenOperario()}`)
      .send({ estado: 'en_proceso', hora_dispositivo: minutosAtras(5).toISOString() })

    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/UUID/)
  })

  it('avance reenviado: no se vuelve a guardar', async () => {
    pool.query.mockImplementation(responder([
      ['SELECT id_operario FROM programacion_planta', [[{ id_operario: 5 }]]],
      ['FROM sincronizaciones_actividad WHERE id_accion', [[{ accion: 'avance' }]]],
    ]))

    const res = await request(app).patch('/api/programacion/50/avance')
      .set('Authorization', `Bearer ${tokenOperario()}`).send({ porcentaje_avance: 40, id_accion: ID })

    expect(res.status).toBe(200)
    expect(res.body.sincronizacion).toEqual({ repetida: true })
    expect(llamadas('UPDATE programacion_planta')).toHaveLength(0)
  })

  it('avance sin conexión: se guarda y queda registrado', async () => {
    pool.query.mockImplementation(responder([
      ['SELECT id_operario FROM programacion_planta', [[{ id_operario: 5 }]]],
      ['FROM sincronizaciones_actividad WHERE id_accion', [[]]],
      ['SELECT estado, id_fase_proyecto FROM programacion_planta', [[{ estado: 'en_proceso', id_fase_proyecto: null }]]],
    ]))

    const res = await request(app).patch('/api/programacion/50/avance')
      .set('Authorization', `Bearer ${tokenOperario()}`)
      .send({ porcentaje_avance: 40, id_accion: ID, hora_dispositivo: minutosAtras(10).toISOString() })

    expect(res.status).toBe(200)
    expect(llamadas('UPDATE programacion_planta SET porcentaje_avance')[0][1]).toEqual([40, '50'])
    expect(llamadas('INSERT INTO sincronizaciones_actividad')[0][1].slice(0, 3)).toEqual([ID, 50, 'avance'])
  })

  it('GET /:id/sincronizaciones: el operario solo ve las de sus actividades', async () => {
    pool.query.mockImplementation(responder([
      ['roles_permisos', [[{ permitido: 1 }]]],
      ['FROM sincronizaciones_actividad s', [[{ id_sincronizacion: 1, accion: 'iniciar', ajustada: 1, motivo: 'Se cruza con otra actividad' }]]],
    ]))

    const res = await request(app).get('/api/programacion/50/sincronizaciones')
      .set('Authorization', `Bearer ${tokenOperario()}`)

    expect(res.status).toBe(200)
    expect(res.body[0]).toMatchObject({ accion: 'iniciar', ajustada: true })
    const [sql, valores] = llamadas('FROM sincronizaciones_actividad s')[0]
    expect(sql).toContain('pp.id_operario = ?')
    expect(valores).toEqual([5, '50'])
  })
})
