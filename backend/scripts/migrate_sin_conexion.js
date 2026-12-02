// SC-05 (docs/cambios/sin-conexion.md): auditoría de las acciones que la app móvil
// guardó sin conexión y envió después. Se puede ejecutar más de una vez: solo crea
// la tabla si no existe. Necesita evidencias_fotograficas (migrate_evidencias).
import pool from '../src/config/db.js'

const SQL_SINCRONIZACIONES = `CREATE TABLE IF NOT EXISTS sincronizaciones_actividad (
  id_sincronizacion INT          NOT NULL AUTO_INCREMENT,
  id_accion         CHAR(36)     NOT NULL     COMMENT 'UUID que la app le pone a cada acción: evita aplicarla dos veces',
  id_programacion   INT          NOT NULL,
  accion            ENUM('iniciar','completar','avance','foto') NOT NULL,
  hora_dispositivo  DATETIME     DEFAULT NULL COMMENT 'Hora en que el operario tocó el botón (reloj del celular)',
  hora_servidor     DATETIME     NOT NULL     COMMENT 'Cuándo llegó al servidor',
  hora_aplicada     DATETIME     NOT NULL     COMMENT 'Hora que quedó guardada',
  ajustada          TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '1 si la hora del celular no pasó la validación',
  motivo            VARCHAR(120) DEFAULT NULL COMMENT 'Por qué se ajustó la hora',
  id_usuario        INT          DEFAULT NULL,
  id_evidencia      INT          DEFAULT NULL COMMENT 'La foto creada, para responder igual si la app la reenvía',
  PRIMARY KEY (id_sincronizacion),
  UNIQUE KEY uq_sincronizacion_accion (id_accion),
  KEY idx_sincronizacion_prog (id_programacion),
  CONSTRAINT fk_sinc_prog      FOREIGN KEY (id_programacion) REFERENCES programacion_planta(id_programacion)   ON DELETE CASCADE  ON UPDATE CASCADE,
  CONSTRAINT fk_sinc_usuario   FOREIGN KEY (id_usuario)      REFERENCES usuarios(id_usuario)                   ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_sinc_evidencia FOREIGN KEY (id_evidencia)    REFERENCES evidencias_fotograficas(id_evidencia)  ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci`

const run = async () => {
  await pool.query(SQL_SINCRONIZACIONES)
  console.log('✅ Tabla sincronizaciones_actividad creada / verificada')
  await pool.end()
  process.exit(0)
}

run().catch(e => { console.error(e); process.exit(1) })
