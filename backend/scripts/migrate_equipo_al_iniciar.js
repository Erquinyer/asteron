// SC-01: el equipo (máquina o herramienta) lo elige el operario al iniciar la
// actividad; al programar ya no se asigna. Las actividades que siguen
// "programado" con un equipo asignado con el flujo anterior lo pierden, para que
// el operario lo elija al iniciar. Las iniciadas, completadas o canceladas
// conservan el suyo: es el que realmente se usó. Se puede ejecutar más de una vez.
import pool from '../src/config/db.js'

const run = async () => {
  // Desde SC-02 la columna ya no existe (migrate_equipos_actividad.js la reemplaza
  // por la tabla programacion_equipos): no hay nada que hacer.
  const [[col]] = await pool.query(
    `SELECT COUNT(*) AS n FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'programacion_planta' AND COLUMN_NAME = 'id_maquina'`)
  if (!col.n) {
    console.log('ℹ️  programacion_planta.id_maquina ya no existe (ver migrate_equipos_actividad.js)')
    await pool.end()
    process.exit(0)
  }
  const [r] = await pool.query(
    "UPDATE programacion_planta SET id_maquina = NULL WHERE estado = 'programado' AND id_maquina IS NOT NULL")
  console.log(`✅ Actividades programadas sin equipo preasignado (${r.affectedRows} actualizadas)`)
  await pool.end()
  process.exit(0)
}

run().catch(e => { console.error(e); process.exit(1) })
