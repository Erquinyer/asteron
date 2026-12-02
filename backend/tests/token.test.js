import { describe, it, expect } from 'vitest'
import crypto from 'node:crypto'
import { firmarToken, verificarToken, problemaSecreto, SECRETO_EJEMPLO } from '../src/utils/token.js'

const SECRETO = crypto.randomBytes(64).toString('hex')

describe('firmarToken / verificarToken', () => {
  it('debe producir un texto hexadecimal que no se puede leer como JWT', () => {
    // Act
    const token = firmarToken({ id: 7, rol: 'Operario' }, {}, SECRETO)

    // Assert — un JWT normal son 3 partes base64url separadas por puntos
    expect(token).toMatch(/^[0-9a-f]+$/)
    expect(token).not.toContain('.')
    expect(Buffer.from(token, 'hex').toString('utf8')).not.toContain('Operario')
  })

  it('debe recuperar los datos del usuario con el mismo secreto', () => {
    const token = firmarToken({ id: 7, correo: 'op@macromet.com.co', rol: 'Operario' }, {}, SECRETO)

    expect(verificarToken(token, SECRETO)).toMatchObject({ id: 7, correo: 'op@macromet.com.co', rol: 'Operario' })
  })

  it('debe cifrar distinto cada vez aunque el contenido sea igual (IV aleatorio)', () => {
    const a = firmarToken({ id: 7 }, { noTimestamp: true }, SECRETO)
    const b = firmarToken({ id: 7 }, { noTimestamp: true }, SECRETO)

    expect(a).not.toBe(b)
  })

  it('debe rechazar un token con un solo byte alterado', () => {
    // Arrange — se cambia el último carácter hexadecimal
    const token = firmarToken({ id: 7, rol: 'Operario' }, {}, SECRETO)
    const alterado = token.slice(0, -1) + (token.at(-1) === '0' ? '1' : '0')

    // Act + Assert — lo detecta GCM (la etiqueta de autenticación ya no coincide)
    // antes de llegar a revisar la firma del JWT
    expect(() => verificarToken(alterado, SECRETO)).toThrow(/unable to authenticate data/)
  })

  it('debe rechazar un token cifrado con otro secreto', () => {
    const token = firmarToken({ id: 7 }, {}, crypto.randomBytes(64).toString('hex'))

    expect(() => verificarToken(token, SECRETO)).toThrow()
  })

  it('debe rechazar un token vencido', () => {
    const token = firmarToken({ id: 7 }, { expiresIn: -60 }, SECRETO)

    expect(() => verificarToken(token, SECRETO)).toThrow(/expired/)
  })

  it.each([
    ['vacío', ''],
    ['con caracteres que no son hexadecimales', 'zz11'],
    ['de longitud impar', 'abc'],
    ['demasiado corto', 'ab'.repeat(20)],
    ['que no es texto', null],
  ])('debe rechazar un token %s', (_caso, token) => {
    expect(() => verificarToken(token, SECRETO)).toThrow()
  })
})

describe('problemaSecreto', () => {
  it('debe aceptar 64 bytes en hexadecimal', () => {
    expect(problemaSecreto(SECRETO, 'development')).toBeNull()
    expect(problemaSecreto(SECRETO, 'production')).toBeNull()
  })

  it.each([
    ['ausente', undefined],
    ['el valor antiguo', 'asteron_super_secret_2026'],
    ['hexadecimal pero corto', crypto.randomBytes(32).toString('hex')],
    ['de 128 caracteres que no son hexadecimales', 'g'.repeat(128)],
  ])('debe rechazar un secreto %s', (_caso, secreto) => {
    expect(problemaSecreto(secreto, 'development')).toMatch(/64 bytes en hexadecimal/)
  })

  it('debe permitir el secreto de ejemplo en desarrollo pero no en producción', () => {
    expect(problemaSecreto(SECRETO_EJEMPLO, 'development')).toBeNull()
    expect(problemaSecreto(SECRETO_EJEMPLO, 'production')).toMatch(/ejemplo en producción/)
  })
})
