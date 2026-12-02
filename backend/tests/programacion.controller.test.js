import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import pool from '../src/config/db.js'
import {
  corregirTiempos, getAll, getByFase, getCorrecciones, getEquipos, getOcupados, getPlantilla,
  previsualizarImportar, recomputeFase, remove, updateAvance, updateEstado,
} from '../src/controllers/programacion.controller.js'
import ExcelJS from 'exceljs'
import { crearRes } from './helpers/express.js'

// Doble de prueba de la BD. Cada test declara qué responde cada consulta según
// un fragmento de su SQL (no por orden de llamada), así agregar una consulta al
// controlador no desalinea las demás respuestas.
vi.mock('../src/config/db.js', () => ({ default: { query: vi.fn(), getConnection: vi.fn() } }))

const responder = (reglas) => async (sql) => {
  const regla = reglas.find(([fragmento]) => sql.includes(fragmento))
  return regla ? regla[1] : [[]]
}
const llamadas = (fragmento) => pool.query.mock.calls.filter(([sql]) => sql.includes(fragmento))

const usuario = { id: 3, rol: 'Coordinador de Planta' }

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => vi.useRealTimers())

describe('programacion.recomputeFase', () => {
  it('no toca la fase si no tiene actividades activas (queda en control manual)', async () => {
    // Arrange
    pool.query.mockImplementation(responder([['FROM programacion_planta', [[]]]]))
    // Act
    await recomputeFase(70)
    // Assert
    expect(llamadas('UPDATE fases_proyecto')).toHaveLength(0)
  })

  it('marca la fase completada con el promedio de avance cuando todas sus actividades terminaron', async () => {
    pool.query.mockImplementation(responder([
      ['FROM programacion_planta', [[{ estado: 'completado', porcentaje_avance: 100 }, { estado: 'completado', porcentaje_avance: 100 }]]],
      ['FROM fases_proyecto', [[{ estado: 'en_curso', porcentaje_avance: 50 }]]],
    ]))

    await recomputeFase(70)

    expect(llamadas('UPDATE fases_proyecto')[0][1]).toEqual(['completada', 100, 70])
    // Cada cambio automático queda en el historial de la fase
    expect(llamadas('INSERT INTO historial_fases')[0][1]).toEqual(
      [70, 'en_curso', 'completada', 100, expect.stringContaining('Programación')])
  })

  it('deja la fase en curso si hay actividades mezcladas', async () => {
    pool.query.mockImplementation(responder([
      ['FROM programacion_planta', [[{ estado: 'en_proceso', porcentaje_avance: 40 }, { estado: 'programado', porcentaje_avance: 0 }]]],
      ['FROM fases_proyecto', [[{ estado: 'pendiente', porcentaje_avance: 0 }]]],
    ]))

    await recomputeFase(70)

    expect(llamadas('UPDATE fases_proyecto')[0][1]).toEqual(['en_curso', 20, 70])
  })

  it('no escribe nada si la fase ya tiene ese estado y avance', async () => {
    pool.query.mockImplementation(responder([
      ['FROM programacion_planta', [[{ estado: 'programado', porcentaje_avance: 0 }]]],
      ['FROM fases_proyecto', [[{ estado: 'pendiente', porcentaje_avance: 0 }]]],
    ]))

    await recomputeFase(70)

    expect(llamadas('UPDATE fases_proyecto')).toHaveLength(0)
    expect(llamadas('INSERT INTO historial_fases')).toHaveLength(0)
  })
})

describe('programacion.getOcupados', () => {
  it('con ?fecha= suma los ocupados ese día y devuelve ids sin repetir ni nulos', async () => {
    pool.query.mockResolvedValueOnce([[
      { id_operario: 5, id_maquina: 9 }, { id_operario: 5, id_maquina: null }, { id_operario: 6, id_maquina: 9 },
    ]])
    const res = crearRes()

    await getOcupados({ query: { fecha: '2999-03-10' } }, res)

    expect(pool.query.mock.calls[0][0]).toContain('fecha = ?')
    expect(pool.query.mock.calls[0][1]).toEqual(['2999-03-10'])
    expect(res.json).toHaveBeenCalledWith({ operarios: [5, 6], maquinas: [9] })
  })

  it('sin fecha solo bloquea a quien tiene una actividad en curso ahora', async () => {
    pool.query.mockResolvedValueOnce([[]])

    await getOcupados({ query: {} }, crearRes())

    expect(pool.query.mock.calls[0][0]).not.toContain('fecha = ?')
  })

  it('responde 500 genérico si falla la BD', async () => {
    pool.query.mockRejectedValueOnce(new Error('conexión perdida'))
    const res = crearRes()

    await getOcupados({ query: {} }, res)

    expect(res.status).toHaveBeenCalledWith(500)
  })
})

describe('programacion.updateEstado', () => {
  const req = (estado, extra = {}) => ({ params: { id: '50' }, body: { estado, ...extra }, user: usuario })
  const ACTIVIDAD = 'pp.id_operario, pp.hora_inicio'
  const corte = { fecha: new Date('2026-11-20T00:00:00'), id_fase_proyecto: 70, id_operario: 5, hora_inicio: null, categoria_equipo: 'maquinaria_pesada' }
  // Equipos que devuelve la consulta bloqueante (FROM maquinaria WHERE id_maquina IN)
  const equipo = (id, nombre, categoria = 'maquinaria_pesada', estado = 'activa') => ({ id_maquina: id, nombre, categoria, estado })
  const EQUIPOS = (...lista) => ['FROM maquinaria\n     WHERE id_maquina IN', [lista]]
  let conn
  beforeEach(() => {
    // Iniciar y volver a programado usan una transacción: la conexión responde con las mismas reglas que el pool
    conn = { query: (...a) => pool.query(...a), beginTransaction: vi.fn(), commit: vi.fn(), rollback: vi.fn(), release: vi.fn() }
    pool.getConnection.mockResolvedValue(conn)
  })

  it('400 si el estado no existe', async () => {
    const res = crearRes()

    await updateEstado(req('terminado-a-medias'), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(pool.query).not.toHaveBeenCalled()
  })

  it('404 si la actividad no existe', async () => {
    pool.query.mockImplementation(responder([]))
    const res = crearRes()

    await updateEstado(req('en_proceso'), res)

    expect(res.status).toHaveBeenCalledWith(404)
  })

  it('409 al iniciar si el operario ya tiene otra actividad en curso', async () => {
    pool.query.mockImplementation(responder([
      [ACTIVIDAD, [[corte]]],
      ['WHERE id_operario=? AND estado=\'en_proceso\'', [[{ 1: 1 }]]],
    ]))
    const res = crearRes()

    await updateEstado(req('en_proceso', { id_maquinas: [9] }), res)

    expect(res.status).toHaveBeenCalledWith(409)
    expect(res.json.mock.calls[0][0].message).toMatch(/operario/)
    expect(llamadas('UPDATE programacion_planta')).toHaveLength(0)
  })

  it('al iniciar, el servidor fija la hora de inicio (no el cliente)', async () => {
    vi.useFakeTimers({ now: new Date('2026-11-20T08:00:00') })
    pool.query.mockImplementation(responder([[ACTIVIDAD, [[corte]]], EQUIPOS(equipo(9, 'Tronzadora'))]))
    const res = crearRes()

    await updateEstado(req('en_proceso', { id_maquinas: [9] }), res)

    const [, valores] = llamadas('UPDATE programacion_planta')[0]
    expect(valores[0]).toBe('en_proceso')
    expect(valores[1]).toEqual(new Date('2026-11-20T08:00:00'))
    expect(res.json).toHaveBeenCalledWith({ message: 'Estado actualizado', id_maquinas: [9] })
    expect(conn.commit).toHaveBeenCalled()
    expect(conn.release).toHaveBeenCalled()
  })

  it('al completar calcula el tiempo real con las horas registradas e ignora el enviado', async () => {
    vi.useFakeTimers({ now: new Date('2026-11-20T10:30:00') })
    pool.query.mockImplementation(responder([[ACTIVIDAD, [[{ ...corte, hora_inicio: new Date('2026-11-20T08:00:00') }]]]]))

    await updateEstado(req('completado', { tiempo_real: 5 }), crearRes())

    const [sql, valores] = llamadas('UPDATE programacion_planta')[0]
    expect(sql).toContain('porcentaje_avance=?')
    // estado, hora_inicio, hora_fin, tiempo_real (150 min, no los 5 enviados), avance 100, id
    expect(valores[3]).toBe(150)
    expect(valores[4]).toBe(100)
    // Completar no toca los equipos de la actividad
    expect(llamadas('programacion_equipos')).toHaveLength(0)
  })

  it('al completar una actividad que nunca se inició usa el tiempo real enviado', async () => {
    pool.query.mockImplementation(responder([[ACTIVIDAD, [[corte]]]]))

    await updateEstado(req('completado', { tiempo_real: '45' }), crearRes())

    expect(llamadas('UPDATE programacion_planta')[0][1][3]).toBe(45)
  })

  it('recalcula la fase vinculada después de cambiar el estado', async () => {
    pool.query.mockImplementation(responder([[ACTIVIDAD, [[corte]]]]))

    await updateEstado(req('cancelado'), crearRes())

    expect(llamadas('WHERE id_fase_proyecto = ? AND estado != \'cancelado\'')).toHaveLength(1)
  })

  it('volver a "programado" quita los equipos (una actividad programada no tiene)', async () => {
    pool.query.mockImplementation(responder([[ACTIVIDAD, [[{ ...corte, hora_inicio: new Date() }]]]]))

    await updateEstado(req('programado'), crearRes())

    expect(llamadas('DELETE FROM programacion_equipos')).toHaveLength(1)
    expect(llamadas('INSERT INTO programacion_equipos')).toHaveLength(0)
  })

  describe('equipos elegidos por el operario al iniciar (SC-02: pueden ser varios)', () => {
    it('400 si la fase exige equipo y no se elige ninguno', async () => {
      pool.query.mockImplementation(responder([[ACTIVIDAD, [[corte]]]]))
      const res = crearRes()

      await updateEstado(req('en_proceso', { id_maquinas: [] }), res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json.mock.calls[0][0].message).toMatch(/Elige la máquina o herramienta/)
      expect(llamadas('UPDATE programacion_planta')).toHaveLength(0)
    })

    it('guarda varias herramientas en programacion_equipos y las bloquea (FOR UPDATE) en orden', async () => {
      pool.query.mockImplementation(responder([
        [ACTIVIDAD, [[corte]]],
        EQUIPOS(equipo(9, 'Tronzadora'), equipo(31, 'Pulidora', 'herramienta_electrica')),
      ]))
      const res = crearRes()

      await updateEstado(req('en_proceso', { id_maquinas: [31, 9, 9] }), res)

      const [sqlBloqueo, valoresBloqueo] = llamadas('WHERE id_maquina IN')[0]
      expect(sqlBloqueo).toContain('ORDER BY id_maquina FOR UPDATE')
      expect(valoresBloqueo).toEqual([[31, 9]]) // sin repetidos
      expect(llamadas('DELETE FROM programacion_equipos')).toHaveLength(1)
      expect(llamadas('INSERT INTO programacion_equipos')[0][1]).toEqual([[[50, 31], [50, 9]]])
      expect(res.json).toHaveBeenCalledWith({ message: 'Estado actualizado', id_maquinas: [31, 9] })
    })

    it('acepta id_maquina (un solo equipo) por compatibilidad', async () => {
      pool.query.mockImplementation(responder([[ACTIVIDAD, [[corte]]], EQUIPOS(equipo(12, 'Cizalla'))]))

      await updateEstado(req('en_proceso', { id_maquina: 12 }), crearRes())

      expect(llamadas('INSERT INTO programacion_equipos')[0][1]).toEqual([[[50, 12]]])
    })

    it('400 si ninguna de las herramientas es de la categoría que exige la fase', async () => {
      pool.query.mockImplementation(responder([
        [ACTIVIDAD, [[corte]]],
        EQUIPOS(equipo(30, 'Soldadora', 'equipo_mig'), equipo(31, 'Pulidora', 'herramienta_electrica')),
      ]))
      const res = crearRes()

      await updateEstado(req('en_proceso', { id_maquinas: [30, 31] }), res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json.mock.calls[0][0].message).toMatch(/al menos un equipo de maquinaria pesada/)
      expect(conn.rollback).toHaveBeenCalled()
    })

    it('409 si alguna herramienta está en mantenimiento (dice cuál)', async () => {
      pool.query.mockImplementation(responder([
        [ACTIVIDAD, [[corte]]],
        EQUIPOS(equipo(9, 'Tronzadora'), equipo(12, 'Cizalla', 'maquinaria_pesada', 'en_mantenimiento')),
      ]))
      const res = crearRes()

      await updateEstado(req('en_proceso', { id_maquinas: [9, 12] }), res)

      expect(res.status).toHaveBeenCalledWith(409)
      expect(res.json.mock.calls[0][0].message).toBe('Cizalla no se puede usar: está en mantenimiento')
    })

    it('404 si alguna herramienta no existe', async () => {
      pool.query.mockImplementation(responder([[ACTIVIDAD, [[corte]]], EQUIPOS(equipo(9, 'Tronzadora'))]))
      const res = crearRes()

      await updateEstado(req('en_proceso', { id_maquinas: [9, 999] }), res)

      expect(res.status).toHaveBeenCalledWith(404)
    })

    it('409 si alguna herramienta ya la usa otra actividad (dice cuáles) y no guarda nada', async () => {
      pool.query.mockImplementation(responder([
        [ACTIVIDAD, [[corte]]],
        EQUIPOS(equipo(9, 'Tronzadora'), equipo(10, 'Dobladora')),
        ['FROM programacion_equipos pe\n   JOIN programacion_planta pp', [[{ nombre: 'Dobladora' }, { nombre: 'Tronzadora' }]]],
      ]))
      const res = crearRes()

      await updateEstado(req('en_proceso', { id_maquinas: [9, 10] }), res)

      expect(res.status).toHaveBeenCalledWith(409)
      expect(res.json.mock.calls[0][0].message).toBe('Dobladora, Tronzadora ya están en uso o reservado hoy para otra actividad')
      expect(llamadas('INSERT INTO programacion_equipos')).toHaveLength(0)
      expect(conn.rollback).toHaveBeenCalled()
    })

    it.each([
      ['más de 10 herramientas', { id_maquinas: Array.from({ length: 11 }, (_, k) => k + 1) }, /máximo 10/],
      ['ids que no son números', { id_maquinas: ['abc'] }, /no son válidos/],
    ])('400 con %s, sin tocar la base de datos', async (_caso, cuerpo, mensaje) => {
      const res = crearRes()

      await updateEstado(req('en_proceso', cuerpo), res)

      expect(res.status).toHaveBeenCalledWith(400)
      expect(res.json.mock.calls[0][0].message).toMatch(mensaje)
      expect(pool.query).not.toHaveBeenCalled()
    })

    it('una fase sin equipo obligatorio se puede iniciar sin elegir ninguno', async () => {
      pool.query.mockImplementation(responder([[ACTIVIDAD, [[{ ...corte, categoria_equipo: null }]]]]))

      await updateEstado(req('en_proceso', { id_maquinas: [] }), crearRes())

      expect(llamadas('WHERE id_maquina IN')).toHaveLength(0)
      expect(llamadas('UPDATE programacion_planta')).toHaveLength(1)
      expect(llamadas('INSERT INTO programacion_equipos')).toHaveLength(0)
    })
  })
})

describe('programacion.updateAvance', () => {
  const req = (porcentaje_avance) => ({ params: { id: '50' }, body: { porcentaje_avance } })

  it('limita el avance a 99 % (el 100 % se reserva para "Completar")', async () => {
    pool.query.mockImplementation(responder([
      ['SELECT estado, id_fase_proyecto', [[{ estado: 'en_proceso', id_fase_proyecto: null }]]],
    ]))
    const res = crearRes()

    await updateAvance(req(150), res)

    expect(llamadas('UPDATE programacion_planta')[0][1]).toEqual([99, '50'])
    expect(res.json).toHaveBeenCalledWith({ message: 'Avance actualizado', porcentaje_avance: 99 })
  })

  it('400 si la actividad no está en proceso', async () => {
    pool.query.mockImplementation(responder([
      ['SELECT estado, id_fase_proyecto', [[{ estado: 'programado', id_fase_proyecto: null }]]],
    ]))
    const res = crearRes()

    await updateAvance(req(30), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(llamadas('UPDATE programacion_planta')).toHaveLength(0)
  })

  it('404 si la actividad no existe', async () => {
    pool.query.mockImplementation(responder([]))
    const res = crearRes()

    await updateAvance(req(30), res)

    expect(res.status).toHaveBeenCalledWith(404)
  })
})

describe('programacion.remove', () => {
  it('404 si no había nada que eliminar', async () => {
    pool.query.mockImplementation(responder([['DELETE FROM programacion_planta', [{ affectedRows: 0 }]]]))
    const res = crearRes()

    await remove({ params: { id: '50' } }, res)

    expect(res.status).toHaveBeenCalledWith(404)
  })

  it('elimina y recalcula la fase que tenía vinculada', async () => {
    pool.query.mockImplementation(responder([
      ['SELECT id_fase_proyecto FROM programacion_planta', [[{ id_fase_proyecto: 70 }]]],
      ['DELETE FROM programacion_planta', [{ affectedRows: 1 }]],
    ]))
    const res = crearRes()

    await remove({ params: { id: '50' } }, res)

    expect(res.json).toHaveBeenCalledWith({ message: 'Registro eliminado' })
    expect(llamadas('WHERE id_fase_proyecto = ? AND estado != \'cancelado\'')).toHaveLength(1)
  })
})

describe('programacion.corregirTiempos', () => {
  let conn
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-11-20T18:00:00') })
    conn = {
      query: vi.fn(), beginTransaction: vi.fn(), commit: vi.fn(), rollback: vi.fn(), release: vi.fn(),
    }
    pool.getConnection.mockResolvedValue(conn)
  })
  const req = (body) => ({
    params: { id: '50' }, user: usuario,
    body: { motivo: 'El operario olvidó finalizar', hora_inicio: '2026-11-20T08:00:00', hora_fin: '2026-11-20T09:30:00', ...body },
  })
  const completada = { estado: 'completado', id_operario: 5, hora_inicio: new Date('2026-11-20T08:00:00'), hora_fin: new Date('2026-11-20T12:00:00'), tiempo_real: 240 }

  it.each([
    ['sin motivo', { motivo: '  ' }, /motivo/],
    ['sin horas', { hora_inicio: 'no-es-fecha' }, /requeridas/],
    ['con el fin antes del inicio', { hora_fin: '2026-11-20T07:00:00' }, /posterior/],
    ['con el fin en el futuro', { hora_fin: '2026-11-20T19:00:00' }, /futuro/],
  ])('400 %s', async (_caso, body, mensaje) => {
    const res = crearRes()

    await corregirTiempos(req(body), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(res.json.mock.calls[0][0].message).toMatch(mensaje)
    expect(pool.getConnection).not.toHaveBeenCalled()
  })

  it('400 si la actividad no está completada', async () => {
    conn.query.mockResolvedValueOnce([[{ ...completada, estado: 'en_proceso' }]])
    const res = crearRes()

    await corregirTiempos(req(), res)

    expect(res.status).toHaveBeenCalledWith(400)
    expect(conn.release).toHaveBeenCalled()
  })

  it('409 si las horas nuevas se cruzan con otra actividad del mismo operario', async () => {
    conn.query
      .mockResolvedValueOnce([[completada]])
      .mockResolvedValueOnce([[{ id_programacion: 51 }]])
    const res = crearRes()

    await corregirTiempos(req(), res)

    expect(res.status).toHaveBeenCalledWith(409)
    expect(conn.beginTransaction).not.toHaveBeenCalled()
  })

  it('corrige las horas y deja la corrección registrada con el valor anterior y el motivo', async () => {
    conn.query
      .mockResolvedValueOnce([[completada]])
      .mockResolvedValueOnce([[]])
      .mockResolvedValue([{}])
    const res = crearRes()

    await corregirTiempos(req(), res)

    expect(res.json).toHaveBeenCalledWith({ message: 'Tiempos corregidos', tiempo_real: 90 })
    const [, registro] = conn.query.mock.calls.find(([sql]) => sql.includes('INSERT INTO correcciones_tiempo'))
    expect(registro[3]).toBe(240) // tiempo real anterior
    expect(registro[6]).toBe(90)  // tiempo real nuevo
    expect(registro[7]).toBe('El operario olvidó finalizar')
    expect(registro[8]).toBe(usuario.id)
    expect(conn.commit).toHaveBeenCalled()
  })

  it('deshace la transacción y responde 500 si falla al guardar', async () => {
    conn.query
      .mockResolvedValueOnce([[completada]])
      .mockResolvedValueOnce([[]])
      .mockRejectedValueOnce(new Error('disco lleno'))
    const res = crearRes()

    await corregirTiempos(req(), res)

    expect(conn.rollback).toHaveBeenCalled()
    expect(res.status).toHaveBeenCalledWith(500)
    expect(conn.release).toHaveBeenCalled()
  })
})

describe('programacion — consultas de solo lectura', () => {
  it('getByFase lista las actividades de esa fase', async () => {
    pool.query.mockResolvedValueOnce([[{ id_programacion: 1 }]])
    const res = crearRes()

    await getByFase({ params: { idFase: '70' }, user: usuario }, res)

    expect(pool.query.mock.calls[0][1]).toEqual(['70'])
    expect(res.json).toHaveBeenCalledWith([{ id_programacion: 1 }])
  })

  it('getCorrecciones lista el historial de correcciones de la actividad', async () => {
    pool.query.mockResolvedValueOnce([[{ id: 1, motivo: 'x' }]])
    const res = crearRes()

    await getCorrecciones({ params: { id: '50' }, user: usuario }, res)

    expect(pool.query.mock.calls[0][1]).toEqual(['50'])
    expect(res.json).toHaveBeenCalledWith([{ id: 1, motivo: 'x' }])
  })
})

describe('programacion — el operario solo ve sus actividades', () => {
  const operario = { id: 8, rol: 'Operario' }

  it('getAll filtra por el operario que consulta', async () => {
    pool.query.mockResolvedValueOnce([[]])

    await getAll({ query: { pendientes: '1' }, user: operario }, crearRes())

    const [sql, valores] = pool.query.mock.calls[0]
    expect(sql).toContain('pp.id_operario = ?')
    expect(valores).toEqual([8])
  })

  it('getAll no filtra a la coordinación de planta', async () => {
    pool.query.mockResolvedValueOnce([[]])

    await getAll({ query: { pendientes: '1' }, user: usuario }, crearRes())

    expect(pool.query.mock.calls[0][0]).not.toContain('pp.id_operario = ?')
  })

  it('getByFase filtra al operario (no tiene el módulo proyectos)', async () => {
    pool.query.mockImplementation(responder([
      ['roles_permisos', [[]]],
      ['FROM programacion_planta', [[{ id_programacion: 1 }]]],
    ]))

    await getByFase({ params: { idFase: '70' }, user: operario }, crearRes())

    const [sql, valores] = llamadas('FROM programacion_planta')[0]
    expect(sql).toContain('pp.id_operario = ?')
    expect(valores).toEqual(['70', 8])
  })

  it('getByFase no filtra a un rol que sigue proyectos', async () => {
    pool.query.mockImplementation(responder([
      ['roles_permisos', [[{ permitido: 1 }]]],
      ['FROM programacion_planta', [[]]],
    ]))

    await getByFase({ params: { idFase: '70' }, user: { id: 4, rol: 'Ejecutivo Comercial' } }, crearRes())

    expect(llamadas('FROM programacion_planta')[0][1]).toEqual(['70'])
  })

  it('getEquipos responde 404 si la actividad es de otro operario', async () => {
    pool.query.mockImplementation(responder([
      ['pp.id_operario, pp.hora_inicio', [[{ fecha: new Date('2026-11-20T00:00:00'), id_operario: 99 }]]],
    ]))
    const res = crearRes()

    await getEquipos({ params: { id: '50' }, user: operario }, res)

    expect(res.status).toHaveBeenCalledWith(404)
    expect(llamadas('FROM maquinaria m')).toHaveLength(0)
  })

  it('getCorrecciones solo devuelve las de sus actividades', async () => {
    pool.query.mockResolvedValueOnce([[]])

    await getCorrecciones({ params: { id: '50' }, user: operario }, crearRes())

    const [sql, valores] = pool.query.mock.calls[0]
    expect(sql).toContain('pp.id_operario = ?')
    expect(valores).toEqual([8, '50'])
  })
})

describe('programacion.getEquipos', () => {
  it('lista todos los equipos (no dados de baja) con su disponibilidad, motivo y la categoría de la fase', async () => {
    // Arrange
    pool.query.mockImplementation(responder([
      ['pp.id_operario, pp.hora_inicio', [[{ fecha: new Date('2026-11-20T00:00:00'), id_fase_proyecto: 70, categoria_equipo: 'maquinaria_pesada' }]]],
      ['FROM maquinaria m', [[
        { id_maquina: 9, nombre: 'Tronzadora', categoria: 'maquinaria_pesada', estado: 'activa', ocupado_por: null },
        { id_maquina: 10, nombre: 'Cizalla', categoria: 'maquinaria_pesada', estado: 'activa', ocupado_por: 'en_proceso' },
        { id_maquina: 31, nombre: 'Pulidora', categoria: 'herramienta_electrica', estado: 'activa', ocupado_por: 'programado' },
        { id_maquina: 12, nombre: 'Prensa', categoria: 'maquinaria_pesada', estado: 'en_mantenimiento', ocupado_por: null },
      ]]],
      ['SELECT id_maquina FROM programacion_equipos', [[{ id_maquina: 9 }]]],
    ]))
    const res = crearRes()

    // Act
    await getEquipos({ params: { id: '50' }, user: usuario }, res)

    // Assert
    const cuerpo = res.json.mock.calls[0][0]
    expect(cuerpo).toMatchObject({ requerido: true, categoria: 'maquinaria_pesada', maximo: 10, seleccionados: [9] })
    expect(cuerpo.equipos.map(e => [e.id_maquina, e.disponible, e.motivo])).toEqual([
      [9, true, null],
      [10, false, 'En uso en otra actividad'],
      [31, false, 'Reservado hoy para otra actividad'],
      [12, false, 'Está en mantenimiento'],
    ])
    const [sql, valores] = llamadas('FROM maquinaria m')[0]
    expect(sql).toContain("m.estado <> 'dado_de_baja'")
    expect(valores).toEqual(['50', '2026-11-20'])
  })

  it('404 si la actividad no existe', async () => {
    pool.query.mockImplementation(responder([]))
    const res = crearRes()

    await getEquipos({ params: { id: '999' }, user: usuario }, res)

    expect(res.status).toHaveBeenCalledWith(404)
  })
})

describe('carga masiva sin equipo (SC-01)', () => {
  it('la plantilla no trae la columna Maquina y explica que el equipo lo elige el operario', async () => {
    // Arrange
    pool.query.mockImplementation(responder([['FROM usuarios u', [[{ codigo_empleado: 'EMP-007', nombre: 'Martín Pérez' }]]]]))
    const res = { setHeader: vi.fn(), send: vi.fn(), status: vi.fn(), json: vi.fn() }

    // Act
    await getPlantilla({}, res)

    // Assert
    const libro = new ExcelJS.Workbook()
    await libro.xlsx.load(res.send.mock.calls[0][0])
    const encabezados = libro.getWorksheet('Programación').getRow(1).values.filter(Boolean)
    expect(encabezados).toEqual(['Fecha', 'Operario', 'Proyecto', 'Item', 'Fase', 'TiempoEstimado', 'Observaciones'])
    expect(libro.getWorksheet('Maquinas')).toBeUndefined()
    const instrucciones = libro.getWorksheet('Instrucciones').getColumn(2).values.join(' ')
    expect(instrucciones).toContain('la elige el operario al iniciar')
  })

  it('la vista previa avisa que la columna Maquina de la plantilla anterior se ignora', async () => {
    // Arrange — archivo viejo con columna Maquina; fila sin proyecto, operario libre
    pool.query.mockImplementation(responder([['FROM usuarios u', [[{ id_usuario: 7, codigo_empleado: 'EMP-007', nombre: 'Martín Pérez' }]]]]))
    const csv = `Fecha,Operario,Maquina\n2999-03-10,EMP-007,TZ-01\n`
    const res = crearRes()

    // Act
    await previsualizarImportar({ file: { buffer: Buffer.from(csv), originalname: 'viejo.csv' } }, res)

    // Assert
    const cuerpo = res.json.mock.calls[0][0]
    expect(cuerpo.aviso).toMatch(/"Maquina" ya no se usa/)
    expect(cuerpo.validas).toBe(1)
    expect(cuerpo.columnas).not.toContain('Maquina')
  })
})
