import { beforeEach, describe, expect, it, vi } from 'vitest'
import { updateAvanceTurno, updateEstadoTurno } from '../../api/programacion.service'
import { subirEvidencia } from '../../api/evidencias.service'
import { _reiniciar, guardarAccion, guardarCopia, leerCopia, listarAcciones } from './almacen'
import { nuevoIdAccion, procesarCola } from './enviar'
import { aplicarPendientes, describirAccion } from './vista'

vi.mock('../../api/programacion.service', () => ({ updateEstadoTurno: vi.fn(), updateAvanceTurno: vi.fn() }))
vi.mock('../../api/evidencias.service', () => ({ subirEvidencia: vi.fn() }))

let orden = 0
const accion = (o) => ({
  id_accion: nuevoIdAccion(), id_usuario: 5, id_programacion: 50, id_proyecto: 7, estado: 'pendiente', error: null,
  creada: '2026-12-02T12:02:00.000Z', orden: ++orden, datos: {}, resumen: { fase_nombre: 'Corte' }, ...o,
})
const respuesta = (status, message) => Object.assign(new Error(message), { response: { status, data: { message } } })

beforeEach(async () => {
  vi.resetAllMocks()
  await _reiniciar()
  indexedDB.deleteDatabase('asteron-movil')
})

describe('almacén del celular (IndexedDB)', () => {
  it('guarda la cola en orden y solo devuelve las del usuario', async () => {
    const b = accion({ tipo: 'completar' })
    const a = accion({ tipo: 'iniciar' })
    await guardarAccion(b)
    await guardarAccion(a)
    await guardarAccion(accion({ tipo: 'iniciar', id_usuario: 9 })) // otra persona en el mismo celular

    // En el orden en que se hicieron (b primero), no en el que se guardaron
    expect((await listarAcciones(5)).map(x => x.tipo)).toEqual(['completar', 'iniciar'])
  })

  it('guarda y lee copias con la hora en que se guardaron', async () => {
    await guardarCopia('actividades:5', [{ id_programacion: 1 }])
    const copia = await leerCopia('actividades:5')
    expect(copia.valor).toEqual([{ id_programacion: 1 }])
    expect(new Date(copia.guardada).getTime()).not.toBeNaN()
  })
})

describe('nuevoIdAccion', () => {
  it('genera UUID v4 distintos', () => {
    const a = nuevoIdAccion(), b = nuevoIdAccion()
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(a).not.toBe(b)
  })
})

describe('procesarCola', () => {
  it('envía en orden con id_accion y la hora del celular, y vacía la cola', async () => {
    const iniciar = accion({ tipo: 'iniciar', datos: { id_maquinas: [9] } })
    const avance = accion({ tipo: 'avance', datos: { porcentaje_avance: 40 } })
    const completar = accion({ tipo: 'completar' })
    for (const a of [iniciar, avance, completar]) await guardarAccion(a)
    updateEstadoTurno.mockResolvedValueOnce({ data: { sincronizacion: { ajustada: true } } }).mockResolvedValueOnce({ data: {} })
    updateAvanceTurno.mockResolvedValueOnce({ data: {} })

    const r = await procesarCola(5)

    expect(r).toEqual({ enviadas: 3, ajustadas: 1, conflictos: 0, detenido: null })
    expect(updateEstadoTurno).toHaveBeenNthCalledWith(1, 50,
      { estado: 'en_proceso', id_maquinas: [9], id_accion: iniciar.id_accion, hora_dispositivo: iniciar.creada }, { cola: true })
    expect(updateAvanceTurno).toHaveBeenCalledWith(50, 40, { id_accion: avance.id_accion, hora_dispositivo: avance.creada }, { cola: true })
    expect(updateEstadoTurno.mock.invocationCallOrder[1]).toBeGreaterThan(updateAvanceTurno.mock.invocationCallOrder[0])
    expect(await listarAcciones(5)).toEqual([])
  })

  it('sube la foto reconstruyendo el archivo guardado', async () => {
    await guardarAccion(accion({ tipo: 'foto', datos: { contenido: new Uint8Array([1, 2, 3]).buffer, tipo: 'image/jpeg', nombre: 'a.jpg', descripcion: 'Listo' } }))
    subirEvidencia.mockResolvedValueOnce({ data: {} })

    await procesarCola(5)

    const [datos, config] = subirEvidencia.mock.calls[0]
    expect(datos.foto).toBeInstanceOf(File)
    expect(datos.foto.type).toBe('image/jpeg')
    expect(datos).toMatchObject({ id_proyecto: 7, id_programacion: 50, descripcion: 'Listo' })
    expect(config).toEqual({ cola: true })
  })

  it('se detiene sin señal y deja todo en la cola', async () => {
    await guardarAccion(accion({ tipo: 'iniciar' }))
    await guardarAccion(accion({ tipo: 'completar' }))
    updateEstadoTurno.mockRejectedValueOnce(new Error('Network Error'))

    const r = await procesarCola(5)

    expect(r.detenido).toBe('red')
    expect(updateEstadoTurno).toHaveBeenCalledTimes(1)
    expect(await listarAcciones(5)).toHaveLength(2)
  })

  it('con la sesión vencida se detiene sin perder nada', async () => {
    await guardarAccion(accion({ tipo: 'iniciar' }))
    updateEstadoTurno.mockRejectedValueOnce(respuesta(401, 'Token vencido'))

    expect((await procesarCola(5)).detenido).toBe('sesion')
    expect(await listarAcciones(5)).toHaveLength(1)
  })

  it('herramienta tomada: queda en conflicto y lo siguiente de esa actividad espera; las fotos no', async () => {
    await guardarAccion(accion({ tipo: 'iniciar', datos: { id_maquinas: [9] } }))
    await guardarAccion(accion({ tipo: 'completar' }))
    await guardarAccion(accion({ tipo: 'foto', datos: { contenido: new ArrayBuffer(1), tipo: 'image/png', nombre: 'b.png' } }))
    await guardarAccion(accion({ tipo: 'iniciar', id_programacion: 60 })) // otra actividad
    updateEstadoTurno
      .mockRejectedValueOnce(respuesta(409, 'Tronzadora 01 ya está en uso o reservado hoy para otra actividad'))
      .mockResolvedValueOnce({ data: {} })
    subirEvidencia.mockResolvedValueOnce({ data: {} })

    const r = await procesarCola(5)

    expect(r).toMatchObject({ enviadas: 2, conflictos: 1 })
    const quedan = await listarAcciones(5)
    expect(quedan.map(a => [a.tipo, a.estado])).toEqual([['iniciar', 'conflicto'], ['completar', 'pendiente']])
    expect(quedan[0].error).toEqual({ mensaje: 'Tronzadora 01 ya está en uso o reservado hoy para otra actividad', herramienta: true })
    expect(updateEstadoTurno).toHaveBeenCalledTimes(2) // el completar de la 50 no se intentó
  })
})

describe('aplicarPendientes', () => {
  const lista = [{ id_programacion: 50, estado: 'programado', porcentaje_avance: 0 }, { id_programacion: 60, estado: 'programado' }]

  it('muestra en curso lo iniciado sin señal, con su avance y herramientas', () => {
    const vista = aplicarPendientes(lista, [
      accion({ tipo: 'iniciar', datos: { equipos: [{ id_maquina: 9, nombre: 'Tronzadora 01' }] } }),
      accion({ tipo: 'avance', datos: { porcentaje_avance: 30 } }),
    ])
    expect(vista[0]).toMatchObject({ estado: 'en_proceso', hora_inicio: '2026-12-02T12:02:00.000Z', porcentaje_avance: 30, _pendiente: true })
    expect(vista[0].equipos).toEqual([{ id_maquina: 9, nombre: 'Tronzadora 01' }])
    expect(vista[1]).toEqual(lista[1])
  })

  it('quita lo completado sin señal, salvo que haya un conflicto', () => {
    expect(aplicarPendientes(lista, [accion({ tipo: 'iniciar' }), accion({ tipo: 'completar' })])).toHaveLength(1)
    const conConflicto = aplicarPendientes(lista, [accion({ tipo: 'iniciar', estado: 'conflicto' }), accion({ tipo: 'completar' })])
    expect(conConflicto).toHaveLength(2)
    expect(conConflicto[0]._conflicto.tipo).toBe('iniciar')
  })

  it('describe cada acción para la lista "Acciones por enviar"', () => {
    const hora = new Date('2026-12-02T12:02:00.000Z')
    const hhmm = `${String(hora.getHours()).padStart(2, '0')}:${String(hora.getMinutes()).padStart(2, '0')}`
    expect(describirAccion(accion({ tipo: 'avance', datos: { porcentaje_avance: 40 } }))).toBe(`Avance 40 % · Corte · ${hhmm}`)
  })
})
