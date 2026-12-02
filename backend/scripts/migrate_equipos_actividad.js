// SC-02: una actividad puede usar varias herramientas. El equipo deja de ser una
// columna de programacion_planta (id_maquina) y pasa a la tabla
// programacion_equipos (actividad ↔ equipo, 1FN). Copia los equipos existentes y
// quita la columna. Se puede ejecutar más de una vez.
import pool from '../src/config/db.js'

const existeColumna = async (tabla, columna) => {
  const [[r]] = await pool.query(
    `SELECT COUNT(*) AS n FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`, [tabla, columna])
  return r.n > 0
}
const existeIndice = async (tabla, indice) => {
  const [[r]] = await pool.query(
    `SELECT COUNT(*) AS n FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`, [tabla, indice])
  return r.n > 0
}
const existeFk = async (tabla, fk) => {
  const [[r]] = await pool.query(
    `SELECT COUNT(*) AS n FROM information_schema.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_NAME = ? AND CONSTRAINT_TYPE = 'FOREIGN KEY'`, [tabla, fk])
  return r.n > 0
}

const run = async () => {
  await pool.query(`CREATE TABLE IF NOT EXISTS programacion_equipos (
  id_programacion INT NOT NULL,
  id_maquina      INT NOT NULL,
  PRIMARY KEY (id_programacion, id_maquina),
  KEY idx_equipo_maquina (id_maquina),
  CONSTRAINT fk_pe_programacion FOREIGN KEY (id_programacion) REFERENCES programacion_planta(id_programacion) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pe_maquina      FOREIGN KEY (id_maquina)      REFERENCES maquinaria(id_maquina)            ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`)
  console.log('✅ Tabla programacion_equipos creada / verificada')

  if (await existeColumna('programacion_planta', 'id_maquina')) {
    const [r] = await pool.query(
      `INSERT IGNORE INTO programacion_equipos (id_programacion, id_maquina)
       SELECT id_programacion, id_maquina FROM programacion_planta WHERE id_maquina IS NOT NULL`)
    console.log(`✅ Equipos copiados a programacion_equipos (${r.affectedRows})`)
    if (await existeFk('programacion_planta', 'fk_prog_maquina')) {
      await pool.query('ALTER TABLE programacion_planta DROP FOREIGN KEY fk_prog_maquina')
    }
    if (await existeIndice('programacion_planta', 'idx_fecha_maquina')) {
      await pool.query('ALTER TABLE programacion_planta DROP INDEX idx_fecha_maquina')
    }
    await pool.query('ALTER TABLE programacion_planta DROP COLUMN id_maquina')
    console.log('✅ Columna programacion_planta.id_maquina eliminada')
  } else {
    console.log('ℹ️  programacion_planta.id_maquina ya no existe')
  }
  if (!await existeIndice('programacion_planta', 'idx_fecha')) {
    await pool.query('ALTER TABLE programacion_planta ADD KEY idx_fecha (fecha)')
  }
  await pool.end()
  process.exit(0)
}

run().catch(e => { console.error(e); process.exit(1) })
