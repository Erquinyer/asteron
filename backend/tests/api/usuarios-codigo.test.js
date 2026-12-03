import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// DEF-11 (issue #25, Jira SCRUM-37): el código EMP-NNN automático se repetía en
// altas simultáneas y se atascaba después de EMP-999. BD y bitácora simuladas.
vi.mock('../../src/config/db.js', () => ({ default: { query: vi.fn(), getConnection: vi.fn() } }))
vi.mock('../../src/utils/bitacora.js', () => ({ fotoUsuario: vi.fn(), fotoMaquina: vi.fn(), registrarBitacora: vi.fn() }))
process.env.JWT_SECRET = 'secreto-de-pruebas'

const { firmarToken } = await import('../../src/utils/token.js')
const { default: app } = await import('../../src/app.js')
const { default: pool } = await import('../../src/config/db.js')

const admin = () => firmarToken({ id: 1, correo: 'admin@macromet.com.co', rol: 'Administrador Sistema' })
const alta = (cuerpo = {}) => request(app).post('/api/usuarios').set('Authorization', `Bearer ${admin()}`)
  .send({ nombre: 'Operario Nuevo', correo: 'nuevo@macromet.com.co', password: 'Clave1234', ...cuerpo })
const duplicado = (llave) => Object.assign(new Error('dup'), {
  code: 'ER_DUP_ENTRY', sqlMessage: `Duplicate entry 'x' for key 'usuarios.${llave}'`,
})
const inserts = () => pool.query.mock.calls.filter(([sql]) => sql.startsWith('INSERT INTO usuarios'))

beforeEach(() => vi.resetAllMocks())

describe('DEF-11: código de empleado automático', () => {
  it('calcula el siguiente por número, no por texto: después de EMP-999 sigue EMP-1000', async () => {
    pool.query
      .mockResolvedValueOnce([[{ ultimo: 999 }]])
      .mockResolvedValueOnce([{ insertId: 7 }])
      .mockResolvedValueOnce([[{ id_usuario: 7, codigo_empleado: 'EMP-1000' }]])

    const res = await alta()

    expect(res.status).toBe(201)
    const [sql] = pool.query.mock.calls[0]
    expect(sql).toContain('MAX(CAST(SUBSTRING(codigo_empleado, 5) AS UNSIGNED))')
    expect(sql).not.toContain('ORDER BY codigo_empleado')
    expect(inserts()[0][1][0]).toBe('EMP-1000')
  })

  it('si otra alta simultánea tomó el mismo código, reintenta con el siguiente', async () => {
    pool.query
      .mockResolvedValueOnce([[{ ultimo: 12 }]])
      .mockRejectedValueOnce(duplicado('uq_codigo_empleado')) // la otra alta ganó EMP-013
      .mockResolvedValueOnce([[{ ultimo: 13 }]])
      .mockResolvedValueOnce([{ insertId: 8 }])
      .mockResolvedValueOnce([[{ id_usuario: 8, codigo_empleado: 'EMP-014' }]])

    const res = await alta()

    expect(res.status).toBe(201)
    expect(inserts().map(([, v]) => v[0])).toEqual(['EMP-013', 'EMP-014'])
  })

  it('no reintenta para siempre: tras 10 choques responde 409 del código', async () => {
    for (let i = 0; i < 10; i++) {
      pool.query.mockResolvedValueOnce([[{ ultimo: 20 + i }]]).mockRejectedValueOnce(duplicado('uq_codigo_empleado'))
    }

    const res = await alta()

    expect(res.status).toBe(409)
    expect(res.body.message).toBe('El código de empleado ya está registrado')
    expect(inserts()).toHaveLength(10)
  })

  it('un correo repetido no se reintenta: 409 que dice que es el correo', async () => {
    pool.query.mockResolvedValueOnce([[{ ultimo: 3 }]]).mockRejectedValueOnce(duplicado('uq_usuario_correo'))

    const res = await alta()

    expect(res.status).toBe(409)
    expect(res.body.message).toBe('El correo ya está registrado')
    expect(inserts()).toHaveLength(1)
  })

  it('un código escrito a mano que ya existe no se cambia por otro: 409', async () => {
    pool.query.mockRejectedValueOnce(duplicado('uq_codigo_empleado'))

    const res = await alta({ codigo_empleado: 'EMP-005' })

    expect(res.status).toBe(409)
    expect(res.body.message).toBe('El código de empleado ya está registrado')
    expect(pool.query.mock.calls.some(([sql]) => sql.includes('MAX(CAST'))).toBe(false)
  })
})
