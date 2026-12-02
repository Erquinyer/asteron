import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'

// Token de sesión: un JWT firmado (HS256) que además viaja CIFRADO con
// AES-256-GCM y codificado en hexadecimal. Un JWT normal solo está firmado: su
// contenido (id, correo, rol) se lee en jwt.io sin conocer la clave. Cifrado,
// el cliente recibe un texto opaco que solo el servidor puede abrir, y GCM
// rechaza cualquier byte alterado.
//
// Formato del token (todo en hexadecimal):  iv (12 bytes) | etiqueta (16 bytes) | JWT cifrado

// Clave de ejemplo publicada en backend/.env.example: sirve en desarrollo, pero
// en producción cualquiera podría usarla para fabricar tokens de administrador.
export const SECRETO_EJEMPLO =
  '6f1c9a7e2b4d8f03a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f9a1c3e5b7d9f1' +
  '0a2c4e6f8b1d3f5a7c9e0b2d4f6a8c1e3b5d7f9a0c2e4b6d8f1a3c5e7b9d0f2a'

const IV_BYTES = 12
const ETIQUETA_BYTES = 16
const HEX = /^[0-9a-f]+$/i

// JWT_SECRET debe ser de 64 bytes aleatorios en hexadecimal (128 caracteres),
// como lo genera `pnpm generar-secreto`. Devuelve el mensaje de error o null.
export const problemaSecreto = (secreto, entorno = process.env.NODE_ENV) => {
  if (!secreto || !/^[0-9a-f]{128}$/i.test(secreto)) {
    return 'JWT_SECRET debe ser de 64 bytes en hexadecimal (128 caracteres 0-9 a-f). Genera uno con: pnpm generar-secreto'
  }
  if (entorno === 'production' && secreto.toLowerCase() === SECRETO_EJEMPLO) {
    return 'JWT_SECRET no puede ser el de ejemplo en producción. Genera uno con: pnpm generar-secreto'
  }
  return null
}

// Llave de cifrado derivada de JWT_SECRET con HKDF: firma y cifrado usan llaves
// distintas aunque solo haya un secreto que guardar.
const llaveCifrado = (secreto) =>
  Buffer.from(crypto.hkdfSync('sha256', secreto, '', 'asteron:token:aes-256-gcm', 32))

export const firmarToken = (payload, opciones = {}, secreto = process.env.JWT_SECRET) => {
  const firmado = jwt.sign(payload, secreto, { expiresIn: process.env.JWT_EXPIRES_IN || '8h', ...opciones })
  const iv = crypto.randomBytes(IV_BYTES)
  const cifrador = crypto.createCipheriv('aes-256-gcm', llaveCifrado(secreto), iv)
  const cifrado = Buffer.concat([cifrador.update(firmado, 'utf8'), cifrador.final()])
  return Buffer.concat([iv, cifrador.getAuthTag(), cifrado]).toString('hex')
}

// Descifra y verifica. Lanza error si el texto no es hexadecimal, fue alterado,
// se cifró con otra clave, la firma no coincide o el JWT ya venció.
export const verificarToken = (token, secreto = process.env.JWT_SECRET) => {
  if (typeof token !== 'string' || token.length % 2 !== 0 || !HEX.test(token)) {
    throw new Error('Token con formato inválido')
  }
  const datos = Buffer.from(token, 'hex')
  if (datos.length <= IV_BYTES + ETIQUETA_BYTES) throw new Error('Token con formato inválido')
  const iv = datos.subarray(0, IV_BYTES)
  const etiqueta = datos.subarray(IV_BYTES, IV_BYTES + ETIQUETA_BYTES)
  const descifrador = crypto.createDecipheriv('aes-256-gcm', llaveCifrado(secreto), iv)
  descifrador.setAuthTag(etiqueta)
  const firmado = Buffer.concat([descifrador.update(datos.subarray(IV_BYTES + ETIQUETA_BYTES)), descifrador.final()])
  return jwt.verify(firmado.toString('utf8'), secreto)
}
