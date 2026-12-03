import { describe, expect, it, vi } from 'vitest'
import { horaAplicable, leerSincronizacion } from '../src/utils/sincronizacion.js'

// SC-05: reglas de la hora que manda el celular (docs/cambios/sin-conexion.md, 4.1)
const UUID = '3f2c1a9e-8b7d-4c6e-9f10-1a2b3c4d5e6f'
const ahora = new Date('2026-12-02T10:00:00')
const prog = { id_programacion: 50, id_operario: 5, fecha: new Date('2026-12-02T00:00:00'), hora_inicio: null }
const sinCruce = () => ({ query: vi.fn().mockResolvedValue([[undefined]]) })
const conCruce = () => ({ query: vi.fn().mockResolvedValue([[{ 1: 1 }]]) })
const hace = (min) => new Date(ahora.getTime() - min * 60000)

describe('leerSincronizacion', () => {
  it('devuelve null si la petición no trae los campos (todo sigue como antes)', () => {
    expect(leerSincronizacion({ estado: 'en_proceso' })).toBeNull()
  })

  it('lee el id y la hora del celular', () => {
    const s = leerSincronizacion({ id_accion: UUID.toUpperCase(), hora_dispositivo: '2026-12-02T07:02:00' })
    expect(s.idAccion).toBe(UUID)
    expect(s.horaDispositivo).toEqual(new Date('2026-12-02T07:02:00'))
  })

  it.each([
    ['sin id_accion', { hora_dispositivo: '2026-12-02T07:02:00' }, /UUID/],
    ['id_accion que no es UUID', { id_accion: '123' }, /UUID/],
    ['hora que no es fecha', { id_accion: UUID, hora_dispositivo: 'ayer' }, /hora del dispositivo/],
  ])('400 con %s', (_caso, body, mensaje) => {
    expect(() => leerSincronizacion(body)).toThrow(mensaje)
    try { leerSincronizacion(body) } catch (err) { expect(err.status).toBe(400) }
  })
})

describe('horaAplicable', () => {
  it('usa la hora del celular si pasa todas las reglas', async () => {
    const r = await horaAplicable(sinCruce(), { horaDispositivo: hace(178), ahora, tipo: 'iniciar', prog })
    expect(r).toEqual({ hora: hace(178), ajustada: false, motivo: null })
  })

  it('sin hora del celular usa la de llegada, sin marcar', async () => {
    expect(await horaAplicable(sinCruce(), { horaDispositivo: null, ahora, tipo: 'iniciar', prog }))
      .toEqual({ hora: ahora, ajustada: false, motivo: null })
  })

  it('tolera hasta 2 minutos en el futuro; más, la ajusta', async () => {
    const dentro = await horaAplicable(sinCruce(), { horaDispositivo: new Date(ahora.getTime() + 90000), ahora, tipo: 'iniciar', prog })
    expect(dentro.ajustada).toBe(false)
    const fuera = await horaAplicable(sinCruce(), { horaDispositivo: new Date(ahora.getTime() + 3 * 60000), ahora, tipo: 'iniciar', prog })
    expect(fuera).toEqual({ hora: ahora, ajustada: true, motivo: 'Hora del celular en el futuro' })
  })

  it('ajusta si tiene más de 12 horas', async () => {
    const r = await horaAplicable(sinCruce(), { horaDispositivo: hace(13 * 60), ahora, tipo: 'foto', prog })
    expect(r).toMatchObject({ hora: ahora, ajustada: true, motivo: 'Más de 12 horas sin enviar' })
  })

  it('ajusta si es anterior al día programado', async () => {
    const r = await horaAplicable(sinCruce(), { horaDispositivo: hace(11 * 60), ahora, tipo: 'iniciar', prog })
    expect(r.motivo).toBe('Anterior al día programado')
  })

  it('al completar, ajusta si el fin no es posterior al inicio', async () => {
    const r = await horaAplicable(sinCruce(), {
      horaDispositivo: hace(60), ahora, tipo: 'completar', prog: { ...prog, hora_inicio: hace(30) },
    })
    expect(r.motivo).toBe('Fin anterior al inicio')
  })

  it('al completar, no ajusta un fin en el mismo segundo del inicio (MySQL redondea al segundo)', async () => {
    const inicio = new Date('2026-12-02T09:30:04') // guardado redondeado
    const r = await horaAplicable(sinCruce(), {
      horaDispositivo: new Date('2026-12-02T09:30:03.900'), ahora, tipo: 'completar', prog: { ...prog, hora_inicio: inicio },
    })
    expect(r).toEqual({ hora: inicio, ajustada: false, motivo: null }) // se usa el inicio: tiempo real 0, no negativo
  })

  it('ajusta si se cruza con otra actividad del operario (decisión 3)', async () => {
    const db = conCruce()
    const r = await horaAplicable(db, { horaDispositivo: hace(60), ahora, tipo: 'iniciar', prog })
    expect(r.motivo).toBe('Se cruza con otra actividad')
    const [sql, valores] = db.query.mock.calls[0]
    expect(sql).toContain('hora_inicio < ? AND COALESCE(hora_fin, ?) > ?')
    expect(valores).toEqual([5, 50, hace(60), ahora, hace(60)])
  })

  it('una foto solo revisa futuro y antigüedad (no consulta cruces)', async () => {
    const db = conCruce()
    const r = await horaAplicable(db, { horaDispositivo: hace(30), ahora, tipo: 'foto' })
    expect(r.ajustada).toBe(false)
    expect(db.query).not.toHaveBeenCalled()
  })
})
