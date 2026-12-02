import { describe, expect, it } from 'vitest'
import { cronometro, duracion, equiposDe, fechaCorta, fechaLarga, isoDia } from './formato'

describe('formato de la pantalla Hoy', () => {
  it('formatea duraciones y el cronómetro', () => {
    expect(duracion(90)).toBe('1 h 30 min')
    expect(duracion(120)).toBe('2 h')
    expect(duracion(45)).toBe('45 min')
    expect(duracion(null)).toBe('—')
    expect(cronometro((84 * 60 + 10) * 1000)).toBe('01:24:10')
    expect(cronometro(-5)).toBe('00:00:00')
  })

  it('formatea fechas con componentes locales', () => {
    expect(isoDia('2026-12-02T05:00:00.000Z')).toBe('2026-12-02')
    expect(fechaCorta('2026-12-02')).toBe('Mié 2 dic')
    expect(fechaLarga(new Date(2026, 11, 2))).toBe('Miércoles 2 dic')
  })

  it('lee las herramientas como lista o como texto JSON', () => {
    expect(equiposDe({ equipos: [{ id_maquina: 1 }] })).toHaveLength(1)
    expect(equiposDe({ equipos: '[{"id_maquina":1},{"id_maquina":2}]' })).toHaveLength(2)
    expect(equiposDe({ equipos: null })).toEqual([])
    expect(equiposDe({ equipos: 'no es json' })).toEqual([])
  })
})
