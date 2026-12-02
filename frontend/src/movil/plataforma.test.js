import { describe, expect, it } from 'vitest'
import { correoRecordado, recordarCorreo, rutaInicio, rutaLogin, usaInterfazMovil } from './plataforma'

describe('plataforma móvil', () => {
  it('solo usa la interfaz móvil en la app nativa, con la interfaz activa y para un rol que la tiene', () => {
    const activa = { nativa: true, activa: true }
    expect(usaInterfazMovil('Operario', activa)).toBe(true)
    expect(usaInterfazMovil('Coordinador de Planta', activa)).toBe(false)
    expect(usaInterfazMovil('Operario', { nativa: false, activa: true })).toBe(false)
    expect(usaInterfazMovil('Operario', { nativa: true, activa: false })).toBe(false)
  })

  it('en el navegador todos inician en el dashboard; en la app, el operario en Hoy', () => {
    expect(usaInterfazMovil('Operario')).toBe(false) // jsdom no es la app nativa
    expect(rutaInicio('Operario')).toBe('/dashboard')
    expect(rutaInicio('Operario', { nativa: true, activa: true })).toBe('/m/hoy')
    expect(rutaInicio('Gerente General', { nativa: true, activa: true })).toBe('/dashboard')
  })

  it('manda al login de la app solo si se venía de /m', () => {
    expect(rutaLogin('/m/perfil')).toBe('/m/login')
    expect(rutaLogin('/programacion')).toBe('/login')
    expect(rutaLogin()).toBe('/login')
  })

  it('recuerda y olvida el correo', () => {
    expect(correoRecordado()).toBe('')
    recordarCorreo('soldador1@macromet.com.co')
    expect(correoRecordado()).toBe('soldador1@macromet.com.co')
    recordarCorreo('')
    expect(correoRecordado()).toBe('')
  })
})
