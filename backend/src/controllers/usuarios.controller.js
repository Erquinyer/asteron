import pool   from '../config/db.js'
import bcrypt  from 'bcryptjs'
import { fotoUsuario, registrarBitacora } from '../utils/bitacora.js'
import { responderError } from '../utils/errores.js'

export const getAll = async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id_usuario, u.codigo_empleado, u.nombre, u.correo, u.estado, u.ultimo_login, u.created_at,
             r.id_rol, r.nombre AS rol
      FROM usuarios u
      LEFT JOIN roles r ON u.id_rol = r.id_rol
      ORDER BY u.codigo_empleado, u.nombre`)
    res.json(rows)
  } catch (err) {
    responderError(res, err, 'usuarios.getAll', 'Error al obtener usuarios')
  }
}

export const getRoles = async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT id_rol, nombre, descripcion FROM roles ORDER BY id_rol')
    res.json(rows)
  } catch (err) {
    responderError(res, err, 'usuarios.getRoles', 'Error al obtener roles')
  }
}

// Siguiente código EMP-NNN: el mayor NÚMERO más 1. Antes se ordenaba como texto
// y, como texto, "EMP-999" > "EMP-1000": desde EMP-1000 toda alta sin código
// chocaba (DEF-11, issue #25).
const siguienteCodigoEmpleado = async () => {
  const [[{ ultimo }]] = await pool.query(
    `SELECT COALESCE(MAX(CAST(SUBSTRING(codigo_empleado, 5) AS UNSIGNED)), 0) AS ultimo
     FROM usuarios WHERE codigo_empleado REGEXP '^EMP-[0-9]+$'`)
  return `EMP-${String(Number(ultimo) + 1).padStart(3, '0')}`
}
// En cada choque gana una alta: alcanza para 10 altas sin código exactamente a la vez
const INTENTOS_CODIGO = 10

// Qué llave única se repitió (MySQL la nombra en el mensaje del error)
const llaveRepetida = (err) => (/uq_codigo_empleado/.test(err.sqlMessage || err.message || '') ? 'codigo'
  : /uq_usuario_correo/.test(err.sqlMessage || err.message || '') ? 'correo' : null)

export const create = async (req, res) => {
  const { nombre, correo, password, id_rol, codigo_empleado } = req.body
  if (!nombre || !correo || !password) {
    return res.status(400).json({ message: 'Nombre, correo y contraseña son requeridos' })
  }
  try {
    // El hash va antes de calcular el código: tarda, y entre la lectura y el
    // INSERT agrandaba la ventana en la que otra alta toma el mismo número
    const hash = await bcrypt.hash(password, 10)
    const manual = codigo_empleado?.trim() || null

    // Dos altas a la vez pueden calcular el mismo código: el UNIQUE rechaza la
    // segunda y se reintenta con el siguiente número
    let result
    for (let intento = 1; ; intento++) {
      const codigo = manual || await siguienteCodigoEmpleado()
      try {
        ;[result] = await pool.query(
          `INSERT INTO usuarios (codigo_empleado, nombre, correo, password_hash, id_rol, estado) VALUES (?,?,?,?,?,1)`,
          [codigo, nombre, correo, hash, id_rol || null])
        break
      } catch (err) {
        const reintentar = !manual && err.code === 'ER_DUP_ENTRY' && llaveRepetida(err) === 'codigo' && intento < INTENTOS_CODIGO
        if (!reintentar) throw err
      }
    }
    const [[user]] = await pool.query(
      `SELECT u.id_usuario, u.codigo_empleado, u.nombre, u.correo, u.estado, r.nombre AS rol
       FROM usuarios u LEFT JOIN roles r ON u.id_rol = r.id_rol WHERE u.id_usuario = ?`,
      [result.insertId])
    await registrarBitacora({
      entidad: 'usuario', id_registro: result.insertId, accion: 'crear',
      despues: await fotoUsuario(result.insertId), autor: req.user.id,
    })
    res.status(201).json(user)
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      const llave = llaveRepetida(err)
      return res.status(409).json({ message: llave === 'correo' ? 'El correo ya está registrado'
        : llave === 'codigo' ? 'El código de empleado ya está registrado' : 'El correo o código ya está registrado' })
    }
    responderError(res, err, 'usuarios.create', 'Error al crear usuario')
  }
}

export const update = async (req, res) => {
  const { nombre, correo, password, id_rol, estado, codigo_empleado } = req.body
  try {
    const antes = await fotoUsuario(req.params.id)
    if (password) {
      const hash = await bcrypt.hash(password, 10)
      await pool.query(
        `UPDATE usuarios SET codigo_empleado=?, nombre=?, correo=?, password_hash=?, id_rol=?, estado=? WHERE id_usuario=?`,
        [codigo_empleado || null, nombre, correo, hash, id_rol || null, estado ?? 1, req.params.id])
    } else {
      await pool.query(
        `UPDATE usuarios SET codigo_empleado=?, nombre=?, correo=?, id_rol=?, estado=? WHERE id_usuario=?`,
        [codigo_empleado || null, nombre, correo, id_rol || null, estado ?? 1, req.params.id])
    }
    const [[user]] = await pool.query(
      `SELECT u.id_usuario, u.codigo_empleado, u.nombre, u.correo, u.estado, u.id_rol, r.nombre AS rol
       FROM usuarios u LEFT JOIN roles r ON u.id_rol = r.id_rol WHERE u.id_usuario = ?`,
      [req.params.id])
    if (!user) return res.status(404).json({ message: 'Usuario no encontrado' })
    await registrarBitacora({
      entidad: 'usuario', id_registro: user.id_usuario, accion: 'editar',
      antes, despues: await fotoUsuario(user.id_usuario), autor: req.user.id,
    })
    // La contraseña nunca se guarda en la bitácora, solo que fue cambiada y por quién
    if (password) {
      await registrarBitacora({
        entidad: 'usuario', id_registro: user.id_usuario, accion: 'contrasena',
        antes, autor: req.user.id, detalle: 'Contraseña restablecida por un administrador',
      })
    }
    res.json(user)
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'El correo o código ya está registrado' })
    responderError(res, err, 'usuarios.update', 'Error al actualizar usuario')
  }
}

export const toggleEstado = async (req, res) => {
  try {
    const antes = await fotoUsuario(req.params.id)
    await pool.query(
      `UPDATE usuarios SET estado = IF(estado=1, 0, 1) WHERE id_usuario=?`, [req.params.id])
    const [[user]] = await pool.query(
      `SELECT u.id_usuario, u.nombre, u.estado, r.nombre AS rol
       FROM usuarios u LEFT JOIN roles r ON u.id_rol = r.id_rol WHERE u.id_usuario=?`,
      [req.params.id])
    if (antes) {
      await registrarBitacora({
        entidad: 'usuario', id_registro: Number(req.params.id), accion: 'estado',
        antes, despues: await fotoUsuario(req.params.id), autor: req.user.id,
      })
    }
    res.json(user)
  } catch (err) {
    responderError(res, err, 'usuarios.toggleEstado', 'Error al cambiar estado')
  }
}
