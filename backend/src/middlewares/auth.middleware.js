import { verificarToken } from '../utils/token.js'

// Protege rutas privadas: descifra y verifica el token del header Authorization
// (JWT cifrado en hexadecimal, ver utils/token.js)
export const verifyToken = (req, res, next) => {
  const auth = req.headers.authorization

  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Acceso denegado: token requerido' })
  }

  const token = auth.split(' ')[1]

  try {
    req.user = verificarToken(token)
    next() // token válido → continúa al controlador
  } catch {
    return res.status(401).json({ message: 'Token inválido o expirado' })
  }
}
