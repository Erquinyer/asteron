-- ============================================================
-- BASE DE DATOS: asteron — versión 2.0 (esquema mejorado)
-- Generado: 2026-04-17
-- Cambios documentados al final del archivo
-- ============================================================

DROP DATABASE IF EXISTS asteron;
CREATE DATABASE asteron
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE asteron;

-- ============================================================
-- BLOQUE 1: CATÁLOGOS Y CONTROL DE ACCESO (RBAC)
-- ============================================================

CREATE TABLE roles (
  id_rol       INT          NOT NULL AUTO_INCREMENT,
  nombre       VARCHAR(100) NOT NULL,
  descripcion  TEXT,
  valor_hora   DECIMAL(12,2) DEFAULT NULL COMMENT 'Valor hora del cargo en COP para el costo de mano de obra; NULL = sin definir',
  created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_rol),
  UNIQUE KEY uq_rol_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Tabla de permisos atómicos (RBAC completo)
CREATE TABLE permisos (
  id_permiso   INT          NOT NULL AUTO_INCREMENT,
  nombre       VARCHAR(100) NOT NULL  COMMENT 'Ej: proyectos.crear, maquinaria.ver',
  descripcion  TEXT,
  PRIMARY KEY (id_permiso),
  UNIQUE KEY uq_permiso_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Pivote roles ↔ permisos
CREATE TABLE roles_permisos (
  id_rol      INT NOT NULL,
  id_permiso  INT NOT NULL,
  PRIMARY KEY (id_rol, id_permiso),
  CONSTRAINT fk_rp_rol     FOREIGN KEY (id_rol)     REFERENCES roles(id_rol)         ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rp_permiso FOREIGN KEY (id_permiso) REFERENCES permisos(id_permiso)  ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Fases estándar con campo de orden para secuencia lógica
CREATE TABLE fases_estandar (
  id_fase_estandar  INT          NOT NULL AUTO_INCREMENT,
  nombre            VARCHAR(120) NOT NULL,
  descripcion       TEXT,
  orden             TINYINT UNSIGNED DEFAULT 0  COMMENT 'Orden sugerido de ejecución',
  requiere_turno    TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '0 = fase de control manual (Diseño, Compra, Pintura por tercero): nunca recibe turnos de Programación',
  categoria_equipo  ENUM('maquinaria_pesada','equipo_mig','herramienta_electrica') DEFAULT NULL COMMENT 'Categoría de maquinaria sugerida/requerida para esta fase; NULL = sin equipo obligatorio',
  created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_fase_estandar)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- BLOQUE 2: USUARIOS
-- ============================================================

CREATE TABLE usuarios (
  id_usuario       INT          NOT NULL AUTO_INCREMENT,
  codigo_empleado  VARCHAR(10)  DEFAULT NULL,
  nombre           VARCHAR(120) NOT NULL,
  correo           VARCHAR(255) NOT NULL,
  password_hash    VARCHAR(255) NOT NULL,
  id_rol           INT          DEFAULT NULL,
  estado           TINYINT(1)   DEFAULT 1,
  ultimo_login     DATETIME     DEFAULT NULL,
  politica_datos_version     VARCHAR(10) DEFAULT NULL COMMENT 'Versión de la política de datos que autorizó; NULL = no ha autorizado',
  politica_datos_aceptada_en DATETIME    DEFAULT NULL COMMENT 'Prueba de la autorización (Decreto 1377 de 2013)',
  created_at       DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario),
  UNIQUE KEY uq_usuario_correo (correo),
  UNIQUE KEY uq_codigo_empleado (codigo_empleado),
  CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES roles(id_rol) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- BLOQUE 3: CLIENTES Y CONTACTOS
-- ============================================================

CREATE TABLE clientes (
  id_cliente      INT         NOT NULL AUTO_INCREMENT,
  nombre          VARCHAR(120) NOT NULL,
  nit             VARCHAR(20)  DEFAULT NULL,
  codigo_cliente  VARCHAR(20)  DEFAULT NULL,
  created_at      DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_cliente),
  UNIQUE KEY uq_cliente_codigo (codigo_cliente),
  UNIQUE KEY uq_cliente_nit (nit)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Resuelve 1FN: cada teléfono/correo en su propia fila
CREATE TABLE contactos_cliente (
  id_contacto  INT          NOT NULL AUTO_INCREMENT,
  id_cliente   INT          NOT NULL,
  tipo         ENUM('telefono','celular','correo','otro') NOT NULL,
  valor        VARCHAR(255) NOT NULL,
  principal    TINYINT(1)   DEFAULT 0  COMMENT '1 = contacto principal de ese tipo',
  PRIMARY KEY (id_contacto),
  CONSTRAINT fk_contacto_cliente FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Resuelve 1FN: cada dirección en su propia fila (Dirección 1, Dirección 2, ...)
CREATE TABLE direcciones_cliente (
  id_direccion INT          NOT NULL AUTO_INCREMENT,
  id_cliente   INT          NOT NULL,
  etiqueta     VARCHAR(40)  DEFAULT NULL COMMENT 'Ej: Dirección 1, Bodega, Sede principal',
  direccion    VARCHAR(255) NOT NULL,
  principal    TINYINT(1)   DEFAULT 0,
  PRIMARY KEY (id_direccion),
  CONSTRAINT fk_direccion_cliente FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- BLOQUE 4: PEDIDOS
-- ============================================================

CREATE TABLE pedidos (
  id_pedido    INT          NOT NULL AUTO_INCREMENT,
  id_cliente   INT          DEFAULT NULL,
  fecha_pedido DATE         DEFAULT NULL,
  estado       ENUM('pendiente','en_proceso','entregado','cancelado') NOT NULL DEFAULT 'pendiente',
  descripcion  VARCHAR(255) DEFAULT NULL,
  created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pedido),
  CONSTRAINT fk_pedido_cliente FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE detalle_pedido (
  id_detalle       INT          NOT NULL AUTO_INCREMENT,
  id_pedido        INT          DEFAULT NULL,
  producto         VARCHAR(120) DEFAULT NULL,
  cantidad         INT          DEFAULT NULL,
  estado           ENUM('pendiente','en_produccion','listo','entregado') NOT NULL DEFAULT 'pendiente',
  fecha_entrega_estimada DATE  DEFAULT NULL  COMMENT 'Fecha de entrega propia de este ítem (puede diferir de los demás del pedido)',
  PRIMARY KEY (id_detalle),
  CONSTRAINT fk_detalle_pedido FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Resuelve 1FN: un mismo ítem puede despacharse a varios puntos de entrega,
-- cada uno con su propia cantidad (deben sumar detalle_pedido.cantidad —
-- validado en pedidos.controller.js, no a nivel de base de datos).
-- Reemplaza al antiguo detalle_pedido.punto_descargue (un solo destino por ítem).
CREATE TABLE puntos_entrega_detalle (
  id_entrega   INT          NOT NULL AUTO_INCREMENT,
  id_detalle   INT          NOT NULL,
  direccion    VARCHAR(255) NOT NULL,
  cantidad     INT          NOT NULL,
  PRIMARY KEY (id_entrega),
  CONSTRAINT fk_entrega_detalle FOREIGN KEY (id_detalle) REFERENCES detalle_pedido(id_detalle) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- BLOQUE 5: MAQUINARIA Y MANTENIMIENTOS
-- ============================================================

CREATE TABLE maquinaria (
  id_maquina   INT          NOT NULL AUTO_INCREMENT,
  nombre       VARCHAR(120) NOT NULL,
  codigo       VARCHAR(20)  DEFAULT NULL,
  categoria    ENUM('maquinaria_pesada','equipo_mig','herramienta_electrica') DEFAULT 'maquinaria_pesada',
  marca        VARCHAR(80)  DEFAULT NULL,
  referencia   VARCHAR(80)  DEFAULT NULL,
  serial       VARCHAR(80)  DEFAULT NULL,
  descripcion  VARCHAR(255) DEFAULT NULL,
  ubicacion    VARCHAR(100) DEFAULT NULL,
  estado       ENUM('activa','inactiva','en_mantenimiento','sin_asignar','guardada','dado_de_baja') NOT NULL DEFAULT 'activa',
  id_responsable INT        DEFAULT NULL COMMENT 'Usuario encargado del equipo',
  created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_maquina),
  UNIQUE KEY uq_maquina_codigo (codigo),
  CONSTRAINT fk_maquina_responsable FOREIGN KEY (id_responsable) REFERENCES usuarios(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE mantenimientos (
  id_mantenimiento  INT  NOT NULL AUTO_INCREMENT,
  id_maquina        INT  NOT NULL,
  fecha             DATE NOT NULL,
  tipo              ENUM('preventivo','correctivo','predictivo','calibracion') NOT NULL,
  descripcion       TEXT,
  realizado_por     INT  DEFAULT NULL,
  estado            ENUM('programado','realizado') NOT NULL DEFAULT 'realizado' COMMENT 'programado: fecha es la prevista; realizado: fecha es la de ejecución',
  created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_mantenimiento),
  -- Cambiado de CASCADE a RESTRICT: no se puede eliminar una máquina con historial
  CONSTRAINT fk_mantenimiento_maquina  FOREIGN KEY (id_maquina)    REFERENCES maquinaria(id_maquina) ON DELETE RESTRICT  ON UPDATE CASCADE,
  CONSTRAINT fk_mantenimiento_usuario  FOREIGN KEY (realizado_por) REFERENCES usuarios(id_usuario)   ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- BLOQUE 6: PROYECTOS
-- ============================================================

-- id_cliente eliminado: se deriva siempre desde pedidos.id_cliente
CREATE TABLE proyectos (
  id_proyecto             INT          NOT NULL AUTO_INCREMENT,
  nombre                  VARCHAR(255) NOT NULL,
  objetivo                VARCHAR(255) DEFAULT NULL,
  fecha_inicio            DATE         DEFAULT NULL,
  fecha_fin_estimada      DATE         DEFAULT NULL,
  id_usuario_responsable  INT          DEFAULT NULL,
  id_pedido               INT          DEFAULT NULL,
  prioridad               ENUM('alta','media','baja') NOT NULL DEFAULT 'media',
  created_at              DATETIME     DEFAULT CURRENT_TIMESTAMP,
  updated_at              DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_by              INT          DEFAULT NULL  COMMENT 'Usuario que creó el proyecto',
  PRIMARY KEY (id_proyecto),
  UNIQUE KEY uq_proyecto_pedido (id_pedido),
  CONSTRAINT fk_proyecto_responsable FOREIGN KEY (id_usuario_responsable) REFERENCES usuarios(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_proyecto_pedido      FOREIGN KEY (id_pedido)               REFERENCES pedidos(id_pedido)  ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_proyecto_creado_por  FOREIGN KEY (created_by)              REFERENCES usuarios(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- BLOQUE 7: FASES DE PROYECTO E HISTORIAL
-- ============================================================

CREATE TABLE fases_proyecto (
  id_fase_proyecto    INT           NOT NULL AUTO_INCREMENT,
  id_proyecto         INT           NOT NULL,
  id_fase_estandar    INT           NOT NULL,
  id_detalle_pedido   INT           DEFAULT NULL  COMMENT 'Ítem del pedido al que pertenece esta fase (NULL = fase única del proyecto: Diseño, Compra)',
  id_usuario_asignado INT           DEFAULT NULL  COMMENT 'Responsable único de fases sin turno de planta (Diseño, Compra)',
  fecha_inicio        DATE          DEFAULT NULL,
  fecha_fin           DATE          DEFAULT NULL,
  estado              ENUM('pendiente','en_curso','completada','bloqueada') NOT NULL DEFAULT 'pendiente',
  porcentaje_avance   TINYINT UNSIGNED DEFAULT 0,
  created_at          DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_fase_proyecto),
  CONSTRAINT chk_porcentaje   CHECK (porcentaje_avance BETWEEN 0 AND 100),
  CONSTRAINT fk_fase_proyecto  FOREIGN KEY (id_proyecto)         REFERENCES proyectos(id_proyecto)           ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_fase_estandar  FOREIGN KEY (id_fase_estandar)    REFERENCES fases_estandar(id_fase_estandar) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_fase_detalle   FOREIGN KEY (id_detalle_pedido)   REFERENCES detalle_pedido(id_detalle)       ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_fase_usuario_asignado FOREIGN KEY (id_usuario_asignado) REFERENCES usuarios(id_usuario)      ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Trazabilidad: registra cada cambio de estado en una fase
CREATE TABLE historial_fases (
  id_historial      INT          NOT NULL AUTO_INCREMENT,
  id_fase_proyecto  INT          NOT NULL,
  estado_anterior   VARCHAR(50)  DEFAULT NULL,
  estado_nuevo      VARCHAR(50)  NOT NULL,
  porcentaje        TINYINT UNSIGNED DEFAULT 0,
  cambiado_por      INT          DEFAULT NULL,
  cambiado_en       DATETIME     DEFAULT CURRENT_TIMESTAMP,
  observacion       TEXT,
  PRIMARY KEY (id_historial),
  CONSTRAINT fk_historial_fase    FOREIGN KEY (id_fase_proyecto) REFERENCES fases_proyecto(id_fase_proyecto) ON DELETE CASCADE  ON UPDATE CASCADE,
  CONSTRAINT fk_historial_usuario FOREIGN KEY (cambiado_por)     REFERENCES usuarios(id_usuario)             ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- BLOQUE 8: ACTIVIDADES (time-tracking)
-- ============================================================

CREATE TABLE actividades (
  id_actividad  INT      NOT NULL AUTO_INCREMENT,
  id_usuario    INT      DEFAULT NULL,
  id_fase       INT      NOT NULL,
  hora_inicio   DATETIME NOT NULL,
  hora_fin      DATETIME DEFAULT NULL,
  observacion   TEXT,
  -- duracion_minutos eliminado: campo derivado (TIMESTAMPDIFF(MINUTE, hora_inicio, hora_fin))
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_actividad),
  CONSTRAINT chk_actividad_horas CHECK (hora_fin IS NULL OR hora_fin >= hora_inicio),
  -- FK correctamente declarada (faltaba en v1)
  CONSTRAINT fk_actividad_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)              ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_actividad_fase    FOREIGN KEY (id_fase)    REFERENCES fases_proyecto(id_fase_proyecto)  ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- BLOQUE 9: PROGRAMACIÓN DE PLANTA
-- ============================================================

CREATE TABLE programacion_planta (
  id_programacion   INT  NOT NULL AUTO_INCREMENT,
  fecha             DATE NOT NULL,
  id_operario       INT  DEFAULT NULL,
  id_proyecto       INT  DEFAULT NULL,
  id_fase_proyecto  INT  DEFAULT NULL  COMMENT 'Fase del proyecto en ejecución en esta programación',
  tiempo_estimado   INT  DEFAULT NULL  COMMENT 'En minutos',
  tiempo_real       INT  DEFAULT NULL  COMMENT 'En minutos',
  hora_inicio       DATETIME DEFAULT NULL COMMENT 'Se fija al iniciar la actividad',
  hora_fin          DATETIME DEFAULT NULL COMMENT 'Se fija al completar o cancelar la actividad',
  porcentaje_avance TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '% de avance de la actividad (100 al completar)',
  estado            ENUM('programado','en_proceso','completado','cancelado') NOT NULL DEFAULT 'programado',
  observaciones     TEXT,
  created_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_programacion),
  -- Consultas de la programación y la disponibilidad por fecha
  KEY idx_fecha (fecha),
  CONSTRAINT fk_prog_operario     FOREIGN KEY (id_operario)      REFERENCES usuarios(id_usuario)              ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_prog_proyecto     FOREIGN KEY (id_proyecto)      REFERENCES proyectos(id_proyecto)            ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_prog_fase         FOREIGN KEY (id_fase_proyecto) REFERENCES fases_proyecto(id_fase_proyecto)  ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Equipos (máquinas o herramientas) usados en una actividad (1FN): una
-- actividad puede usar varios. Los elige el operario al iniciarla (SC-01/SC-02).
CREATE TABLE programacion_equipos (
  id_programacion INT NOT NULL,
  id_maquina      INT NOT NULL,
  PRIMARY KEY (id_programacion, id_maquina),
  KEY idx_equipo_maquina (id_maquina),
  CONSTRAINT fk_pe_programacion FOREIGN KEY (id_programacion) REFERENCES programacion_planta(id_programacion) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pe_maquina      FOREIGN KEY (id_maquina)      REFERENCES maquinaria(id_maquina)            ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Alertas que cada usuario ya marcó como atendidas (las alertas se calculan en
-- cada consulta; aquí solo se guarda la clave de las que no debe volver a ver)
CREATE TABLE notificaciones_atendidas (
  id_usuario   INT         NOT NULL,
  clave        VARCHAR(60) NOT NULL,
  atendida_en  DATETIME    DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario, clave),
  CONSTRAINT fk_notif_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Trazabilidad: cada corrección manual de las horas de una actividad
CREATE TABLE correcciones_tiempo (
  id_correccion         INT      NOT NULL AUTO_INCREMENT,
  id_programacion       INT      NOT NULL,
  hora_inicio_anterior  DATETIME DEFAULT NULL,
  hora_fin_anterior     DATETIME DEFAULT NULL,
  tiempo_real_anterior  INT      DEFAULT NULL,
  hora_inicio_nueva     DATETIME NOT NULL,
  hora_fin_nueva        DATETIME NOT NULL,
  tiempo_real_nuevo     INT      NOT NULL,
  motivo                TEXT     NOT NULL,
  corregido_por         INT      DEFAULT NULL,
  corregido_en          DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_correccion),
  CONSTRAINT fk_correccion_prog    FOREIGN KEY (id_programacion) REFERENCES programacion_planta(id_programacion) ON DELETE CASCADE  ON UPDATE CASCADE,
  CONSTRAINT fk_correccion_usuario FOREIGN KEY (corregido_por)   REFERENCES usuarios(id_usuario)                  ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Auditoría: cambios en usuarios y maquinaria (quién, cuándo, antes y después)
CREATE TABLE bitacora_auditoria (
  id_bitacora      INT          NOT NULL AUTO_INCREMENT,
  entidad          ENUM('usuario','maquinaria') NOT NULL,
  id_registro      INT          NOT NULL COMMENT 'Sin FK a propósito: el historial de un equipo eliminado debe seguir consultable',
  nombre_registro  VARCHAR(150) DEFAULT NULL COMMENT 'Nombre al momento del cambio, por si el registro se elimina',
  accion           ENUM('crear','editar','estado','contrasena','eliminar') NOT NULL,
  cambios          JSON         NOT NULL COMMENT '{ campo: { antes, despues } } — solo los campos que cambiaron',
  detalle          VARCHAR(255) DEFAULT NULL,
  id_autor         INT          DEFAULT NULL,
  fecha            DATETIME     NOT NULL,
  PRIMARY KEY (id_bitacora),
  KEY idx_bitacora_registro (entidad, id_registro),
  KEY idx_bitacora_fecha (fecha),
  CONSTRAINT fk_bitacora_autor FOREIGN KEY (id_autor) REFERENCES usuarios(id_usuario) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Permisos por acción (crear / editar / eliminar) de cada rol sobre cada módulo.
-- Los valores por defecto los carga backend/scripts/accionesPorDefecto.js.
CREATE TABLE acciones_modulo (
  id      INT NOT NULL AUTO_INCREMENT,
  id_rol  INT NOT NULL,
  modulo  VARCHAR(50) NOT NULL,
  accion  ENUM('crear','editar','eliminar') NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_rol_mod_acc (id_rol, modulo, accion),
  CONSTRAINT fk_am_rol FOREIGN KEY (id_rol) REFERENCES roles(id_rol) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Enlaces de recuperación de contraseña (RF-05): un solo uso y con vencimiento
CREATE TABLE password_reset_tokens (
  id          INT        NOT NULL AUTO_INCREMENT,
  id_usuario  INT        NOT NULL,
  token       CHAR(64)   NOT NULL COMMENT '32 bytes aleatorios en hexadecimal',
  expires_at  DATETIME   NOT NULL,
  usado       TINYINT(1) NOT NULL DEFAULT 0,
  created_at  DATETIME   DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reset_token (token),
  KEY idx_reset_usuario (id_usuario, usado),
  CONSTRAINT fk_reset_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Evidencia fotográfica (RF-25/RF-26): la imagen se guarda en disco
-- (backend/uploads/evidencias/) y aquí solo el nombre del archivo
CREATE TABLE evidencias_fotograficas (
  id_evidencia      INT          NOT NULL AUTO_INCREMENT,
  id_proyecto       INT          NOT NULL,
  id_fase_proyecto  INT          DEFAULT NULL COMMENT 'Fase a la que corresponde la foto (opcional)',
  id_programacion   INT          DEFAULT NULL COMMENT 'Actividad/turno a la que corresponde la foto (opcional)',
  archivo           VARCHAR(255) NOT NULL     COMMENT 'Nombre generado en el servidor, no el original del usuario',
  nombre_original   VARCHAR(255) DEFAULT NULL,
  descripcion       VARCHAR(255) DEFAULT NULL,
  id_autor          INT          DEFAULT NULL,
  fecha             DATETIME     NOT NULL,
  PRIMARY KEY (id_evidencia),
  UNIQUE KEY uq_evidencia_archivo (archivo),
  KEY idx_evidencia_proyecto_fecha (id_proyecto, fecha),
  CONSTRAINT fk_evidencia_proyecto FOREIGN KEY (id_proyecto)      REFERENCES proyectos(id_proyecto)               ON DELETE CASCADE  ON UPDATE CASCADE,
  CONSTRAINT fk_evidencia_fase     FOREIGN KEY (id_fase_proyecto) REFERENCES fases_proyecto(id_fase_proyecto)     ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_evidencia_prog     FOREIGN KEY (id_programacion)  REFERENCES programacion_planta(id_programacion) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_evidencia_autor    FOREIGN KEY (id_autor)         REFERENCES usuarios(id_usuario)                 ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- SC-05: acciones que la app móvil guardó sin conexión y envió después (auditoría)
CREATE TABLE sincronizaciones_actividad (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- BLOQUE 10: VISTA DE MAQUINARIA (para reportes y listados)
-- ============================================================

CREATE OR REPLACE VIEW v_maquinaria AS
  SELECT
    m.id_maquina,
    m.nombre,
    m.codigo,
    m.categoria,
    m.marca,
    m.referencia,
    m.serial,
    m.ubicacion,
    m.descripcion,
    m.estado,
    COUNT(mt.id_mantenimiento) AS total_mantenimientos,
    MAX(mt.fecha)              AS ultimo_mantenimiento
  FROM maquinaria m
  LEFT JOIN mantenimientos mt ON mt.id_maquina = m.id_maquina
  GROUP BY m.id_maquina;

-- ============================================================
-- FIN DEL ESQUEMA
-- Los datos iniciales (roles, permisos, usuarios, etc.)
-- se cargan ejecutando: node backend/scripts/seed.js
-- ============================================================
