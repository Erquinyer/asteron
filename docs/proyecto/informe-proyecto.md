# Informe del proyecto Asteron

> **Versión 2.0 — 1 dic 2026.** Actualiza el informe de análisis y diseño (versión 1, marzo 2026) con el sistema que realmente está construido.
> - **Se conserva:** el análisis del problema, la línea de negocio, los objetivos, las historias de usuario y los métodos de recolección.
> - **Se reescribe:** el alcance, las tecnologías, la base de datos, la arquitectura, los requisitos, los actores, los casos de uso y los diagramas.
>
> El diccionario de datos y el diagrama entidad-relación se generan desde `Data Base/asteron_v2.sql`. La versión 1 queda en el historial de git.

![informe figura 1](img/informe-01.png)

**SISTEMA DE INFORMACIÓN PARA LA GESTIÓN Y CONTROL DE PROYECTOS PRODUCTIVOS EN MACROMET S.A.S.**

**INSTRUCTOR**

**EQUIPO**

GABRIEL ALEJANDRO LEAL HERNANDEZ

NIXON HERNAN ALEJO BARACALDO

DAVID ESTEBAN ALEJO BARACALDO

## Control de versiones del documento

| Versión | Fecha | Cambios |
|---|---|---|
| 1.0 | Marzo 2026 | Análisis y diseño inicial: FastAPI, PostgreSQL y 5 módulos. |
| 2.0 | 1 dic 2026 | Actualizado al sistema construido: React + Node.js/Express + MySQL, 12 módulos, 25 tablas, roles reales de Macromet, requisitos RF/RNF con su estado, casos de uso y diagramas actuales. |
| 2.4 | 2 dic 2026 | SC-05 (entrega 1): tabla `sincronizaciones_actividad` (26 tablas) para las acciones que la app guarda sin conexión; CU-11 acepta la hora del celular validada. |
| 2.3 | 2 dic 2026 | CU-09: mensaje propio cuando el operario tiene una actividad en curso. |
| 2.2 | 2 dic 2026 | SC-04: el operario ajusta el avance de sus actividades en curso (CU-11). |
| 2.1 | 2 dic 2026 | SC-03: el operario solo ve sus propias actividades (nuevo CU-18, actores y diagrama de casos de uso actualizados). |

# INTRODUCCIÓN

El presente informe expone la situación actual de la empresa **Macromet S.A.S.** en relación con la gestión de sus procesos productivos y el control de los proyectos que desarrolla. Actualmente, la empresa enfrenta dificultades significativas debido a la falta de un sistema centralizado que permita gestionar de manera eficiente los proyectos, sus fases, la asignación de recursos y el seguimiento en tiempo real del avance operativo.

Como respuesta a esta necesidad, se propone el desarrollo del sistema de información **ASTERON**, una plataforma orientada principalmente al control y monitoreo de proyectos productivos, incorporando herramientas para registrar avances, gestionar tiempos, programar actividades y asignar recursos dentro de la planta de producción.

**ASTERON** busca modernizar y digitalizar los procesos internos de **Macromet**, permitiendo que la información sea accesible, confiable y actualizada, facilitando la toma de decisiones y aumentando la eficiencia operativa de la organización.

# DESCRIPCIÓN DEL CASO (PROBLEMA)

Macromet S.A.S., dedicada a la fabricación de exhibidores y estructuras metálicas para diversas marcas, realiza sus procesos de manera manual o con herramientas aisladas como hojas de cálculo, documentos impresos o comunicación informal.

Esto ha generado una serie de problemáticas operativas críticas:

### **Principales dificultades identificadas**

1. **Falta de control y trazabilidad de los proyectos:**
No existe un registro consolidado que permita visualizar las fases de cada proyecto, su estado actual y los responsables asignados.
2. **Programación diaria de planta deficiente:**
La asignación de tareas se realiza manualmente, lo que genera confusión, duplicidad de esfuerzos y retrasos.
3. **Ausencia de medición de tiempos reales por proyecto:**
Los supervisores no cuentan con información confiable sobre cuánto tiempo toma cada actividad, afectando el análisis de productividad.
4. **Dificultad para registrar y consultar avances operativos:**
El seguimiento se hace verbal o por mensajes aislados, lo que dificulta el control en tiempo real.
5. **Mala organización de recursos (maquinaria, operarios, herramientas):**
No hay un sistema que valide disponibilidad ni que garantice un uso eficiente de los recursos.

Estas limitaciones afectan la eficiencia, aumentan los errores operativos y dificultan cumplir a tiempo con los compromisos de producción.

**LÍNEA DE NEGOCIO MACROMET \- ASTERON**

Macromet es una empresa perteneciente al sector metalmecánico, especializada en la fabricación, diseño y producción de estructuras metálicas y mobiliario industrial a la medida. Su actividad económica principal consiste en transformar diversos materiales metálicos mediante procesos como:

• Corte

• Doblado

• Soldadura

• Pulido

• Ensamble

• Acabados

• Empaque

• Logística de entrega e instalación

La empresa trabaja bajo un enfoque personalizado por proyecto, lo que implica que cada producto es fabricado según las especificaciones técnicas del cliente. Esto exige una coordinación muy precisa entre las áreas de producción, supervisión, calidad y logística.

Actualmente, **Macromet** enfrenta varias dificultades debido a que gran parte de sus procesos se realizan de manera manual, utilizando planillas, fotografías sueltas y comunicación verbal. Esto genera problemas como:

• Falta de trazabilidad en los proyectos

• Control deficiente de los tiempos reales de mano de obra

• Dificultad para registrar avances en tiempo real

• Pérdida de información o datos incompletos

• Procesos de mantenimiento poco documentados

• Dificultad para generar reportes confiables

El proyecto **ASTERON** nace como una solución tecnológica integral que permitirá digitalizar los procesos de producción y mantenimiento, mejorar la eficiencia operativa y ofrecer información en tiempo real para la toma de decisiones.

# OBJETIVOS DEL PROYECTO

## OBJETIVO GENERAL

Desarrollar un sistema de información denominado **ASTERON** que permita gestionar, controlar y monitorear los proyectos productivos de Macromet, integrando el registro de fases, tiempos, responsables, programación de planta y reportes para mejorar la eficiencia operativa.

## **Objetivos Específicos**

1. Diseñar un módulo central para la **gestión y control de proyectos**, con sus fases, responsables y estados.
2. Implementar un sistema para el **registro y monitoreo del tiempo invertido por proyecto**.
3. Crear un módulo de **programación diaria de planta** que asigne tareas, operarios y recursos.
4. Incorporar un módulo básico para la **gestión de usuarios**, roles y permisos.
5. Desarrollar un **dashboard de indicadores** que muestre el estado general de los proyectos.
6. Centralizar la información operativa para facilitar el seguimiento y toma de decisiones.

# ALCANCE DEL PROYECTO

Asteron cubre el ciclo completo de un pedido en Macromet: desde que el cliente lo encarga hasta que el producto se despacha. En el camino controla las fases de producción, la programación diaria de la planta, los tiempos reales y la maquinaria.

| Módulo | Qué resuelve | Ruta |
|---|---|---|
| Dashboard | Indicadores de producción, proyectos recientes y planta del día | `/dashboard` |
| Clientes | Clientes con varias direcciones y contactos | `/clientes` |
| Pedidos | Órdenes de pedido con varios productos y varios puntos de entrega por producto | `/pedidos` |
| Proyectos | Proyecto por pedido, con fases por producto, Kanban, avance automático y evidencia fotográfica | `/proyectos` |
| Programación de planta | Actividades por operario, máquina, fase y día; vistas de pendientes, día, semana y mes; importación desde Excel | `/programacion` |
| Maquinaria | Inventario de equipos con categoría, estado y responsable | `/maquinaria` |
| Mantenimientos | Mantenimientos preventivos, correctivos, predictivos y de calibración, programados y realizados | `/mantenimientos` |
| Usuarios | Personal con cargo y estado | `/usuarios` |
| Reportes | Horas, avance y mantenimientos, con exportación a Excel y PDF | `/reportes` |
| Alertas | Proyectos vencidos, fases retrasadas, tiempo excedido, mantenimientos próximos | Campana en la barra superior |
| Administración | Roles, permisos por módulo y por acción, bitácora de auditoría | `/admin` |
| Perfil y datos personales | Perfil propio, cambio de contraseña y autorización de la política de datos (Ley 1581) | `/perfil`, `/politica-datos` |

**Fuera del alcance de esta versión:** el costo de mano de obra (RF-17; el código existe pero está apagado), la facturación, la nómina, la integración con un ERP y los planos con versiones de la propuesta técnica.

**App móvil:** el mismo frontend se empaqueta para iOS y Android con Capacitor (ver [`app-movil.md`](app-movil.md)).

# TECNOLOGÍAS UTILIZADAS

| Capa | Tecnología | Para qué |
|---|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Recharts | Interfaz web responsive con modo oscuro y gráficas |
| Móvil | Capacitor 8 | Empaquetar el mismo frontend como app iOS y Android |
| Backend | Node.js 22, Express | API REST |
| Base de datos | MySQL 8 (InnoDB, utf8mb4) con `mysql2` | Datos con integridad referencial y transacciones |
| Seguridad | JWT, bcrypt, helmet, límites de intentos | Autenticación, contraseñas cifradas, cabeceras seguras |
| Reportes | exceljs, pdfkit | Exportación a Excel y PDF |
| Correo | Nodemailer | Recuperación de contraseña |
| Documentación de la API | OpenAPI 3 + Swagger UI | `/api/docs` |
| Pruebas | Vitest, Supertest, Testing Library, Playwright, Postman/Newman | Pruebas unitarias, de API, de componente y E2E |
| Despliegue | Docker Compose, Caddy (HTTPS), nginx | Ambiente reproducible y producción |
| Gestión | Git, GitHub (ramas, PR, Actions), Scrum | Control de versiones, integración continua y metodología |

**¿Por qué cambiamos de FastAPI y PostgreSQL a Node.js y MySQL?**

- **Un solo lenguaje en todo el sistema:** JavaScript, tanto en el frontend (React) como en el backend.
- **Es con lo que ya trabajábamos.** Desde el primer sprint el entorno de desarrollo era Node.js y el modelo de datos se diseñó en MySQL Workbench (ver [`../gestion/daily-scrum.md`](../gestion/daily-scrum.md)).

El patrón de arquitectura en capas y el modelo de datos propuestos en la versión 1 se mantuvieron.

# BASE DE DATOS

MySQL 8 con motor InnoDB y codificación utf8mb4. Son **26 tablas** y **40 llaves foráneas**. Cada llave declara qué pasa al borrar el registro padre:

- **CASCADE:** se borra con su padre (por ejemplo, las fases con su proyecto).
- **SET NULL:** conserva el registro, pero sin el vínculo (por ejemplo, una actividad cuyo operario se eliminó).
- **RESTRICT:** impide borrar el registro padre si tiene historial (por ejemplo, una máquina con mantenimientos).

Decisiones de diseño principales:

- **`proyectos` no tiene columna de estado:** el estado se calcula a partir de sus fases, así nunca se contradicen.
- **Las fases se repiten por producto:** cuando el pedido tiene varios productos, desde Corte cada fase se crea una vez por producto, para seguir el avance de cada uno.
- **Primera forma normal (1FN):** las direcciones del cliente, los puntos de entrega de cada producto y las **herramientas de cada actividad** (`programacion_equipos`, una actividad puede usar varias) van en tablas propias, no en una columna con texto ni en una sola columna de equipo.
- **Sin borrado lógico:** se usan las reglas de las llaves foráneas y el estado `dado_de_baja` en maquinaria.

## Diagrama entidad-relación

Muestra solo las llaves primarias (PK) y foráneas (FK). Los demás campos están en el diccionario de datos.

```mermaid
erDiagram
    roles ||--o{ roles_permisos : "id_rol"
    permisos ||--o{ roles_permisos : "id_permiso"
    roles |o--o{ usuarios : "id_rol"
    clientes ||--o{ contactos_cliente : "id_cliente"
    clientes ||--o{ direcciones_cliente : "id_cliente"
    clientes |o--o{ pedidos : "id_cliente"
    pedidos |o--o{ detalle_pedido : "id_pedido"
    detalle_pedido ||--o{ puntos_entrega_detalle : "id_detalle"
    usuarios |o--o{ maquinaria : "id_responsable"
    maquinaria ||--o{ mantenimientos : "id_maquina"
    usuarios |o--o{ mantenimientos : "realizado_por"
    usuarios |o--o{ proyectos : "id_usuario_responsable"
    pedidos |o--o{ proyectos : "id_pedido"
    usuarios |o--o{ proyectos : "created_by"
    proyectos ||--o{ fases_proyecto : "id_proyecto"
    fases_estandar ||--o{ fases_proyecto : "id_fase_estandar"
    detalle_pedido |o--o{ fases_proyecto : "id_detalle_pedido"
    usuarios |o--o{ fases_proyecto : "id_usuario_asignado"
    fases_proyecto ||--o{ historial_fases : "id_fase_proyecto"
    usuarios |o--o{ historial_fases : "cambiado_por"
    usuarios |o--o{ actividades : "id_usuario"
    fases_proyecto ||--o{ actividades : "id_fase"
    usuarios |o--o{ programacion_planta : "id_operario"
    proyectos |o--o{ programacion_planta : "id_proyecto"
    fases_proyecto |o--o{ programacion_planta : "id_fase_proyecto"
    programacion_planta ||--o{ programacion_equipos : "id_programacion"
    maquinaria ||--o{ programacion_equipos : "id_maquina"
    usuarios ||--o{ notificaciones_atendidas : "id_usuario"
    programacion_planta ||--o{ correcciones_tiempo : "id_programacion"
    usuarios |o--o{ correcciones_tiempo : "corregido_por"
    programacion_planta ||--o{ sincronizaciones_actividad : "id_programacion"
    usuarios |o--o{ sincronizaciones_actividad : "id_usuario"
    evidencias_fotograficas |o--o{ sincronizaciones_actividad : "id_evidencia"
    usuarios |o--o{ bitacora_auditoria : "id_autor"
    roles ||--o{ acciones_modulo : "id_rol"
    usuarios ||--o{ password_reset_tokens : "id_usuario"
    proyectos ||--o{ evidencias_fotograficas : "id_proyecto"
    fases_proyecto |o--o{ evidencias_fotograficas : "id_fase_proyecto"
    programacion_planta |o--o{ evidencias_fotograficas : "id_programacion"
    usuarios |o--o{ evidencias_fotograficas : "id_autor"
    roles {
        int id_rol PK
    }
    permisos {
        int id_permiso PK
    }
    roles_permisos {
        int id_rol PK,FK
        int id_permiso PK,FK
    }
    fases_estandar {
        int id_fase_estandar PK
    }
    usuarios {
        int id_usuario PK
        int id_rol FK
    }
    clientes {
        int id_cliente PK
    }
    contactos_cliente {
        int id_contacto PK
        int id_cliente FK
    }
    direcciones_cliente {
        int id_direccion PK
        int id_cliente FK
    }
    pedidos {
        int id_pedido PK
        int id_cliente FK
    }
    detalle_pedido {
        int id_detalle PK
        int id_pedido FK
    }
    puntos_entrega_detalle {
        int id_entrega PK
        int id_detalle FK
    }
    maquinaria {
        int id_maquina PK
        int id_responsable FK
    }
    mantenimientos {
        int id_mantenimiento PK
        int id_maquina FK
        int realizado_por FK
    }
    proyectos {
        int id_proyecto PK
        int id_usuario_responsable FK
        int id_pedido FK
        int created_by FK
    }
    fases_proyecto {
        int id_fase_proyecto PK
        int id_proyecto FK
        int id_fase_estandar FK
        int id_detalle_pedido FK
        int id_usuario_asignado FK
    }
    historial_fases {
        int id_historial PK
        int id_fase_proyecto FK
        int cambiado_por FK
    }
    actividades {
        int id_actividad PK
        int id_usuario FK
        int id_fase FK
    }
    programacion_planta {
        int id_programacion PK
        int id_operario FK
        int id_proyecto FK
        int id_fase_proyecto FK
    }
    programacion_equipos {
        int id_programacion PK,FK
        int id_maquina PK,FK
    }
    notificaciones_atendidas {
        int id_usuario PK,FK
        varchar clave PK
    }
    correcciones_tiempo {
        int id_correccion PK
        int id_programacion FK
        int corregido_por FK
    }
    sincronizaciones_actividad {
        int id_sincronizacion PK
        char id_accion UK
        int id_programacion FK
        int id_usuario FK
        int id_evidencia FK
    }
    bitacora_auditoria {
        int id_bitacora PK
        int id_autor FK
    }
    acciones_modulo {
        int id PK
        int id_rol FK
    }
    password_reset_tokens {
        int id PK
        int id_usuario FK
    }
    evidencias_fotograficas {
        int id_evidencia PK
        int id_proyecto FK
        int id_fase_proyecto FK
        int id_programacion FK
        int id_autor FK
    }
```

## Diccionario de datos

### Usuarios, roles y permisos

#### `roles`

Cargos de Macromet; cada usuario tiene uno.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_rol` | INT | No | PK |  |
| `nombre` | VARCHAR(100) | No | Único |  |
| `descripcion` | TEXT | Sí |  |  |
| `valor_hora` | DECIMAL(12,2) | Sí |  | Valor hora del cargo en COP para el costo de mano de obra; NULL = sin definir |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |

#### `permisos`

Módulos del sistema (dashboard, proyectos, pedidos, …).

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_permiso` | INT | No | PK |  |
| `nombre` | VARCHAR(100) | No | Único | Ej: proyectos.crear, maquinaria.ver |
| `descripcion` | TEXT | Sí |  |  |

#### `roles_permisos`

Qué módulos ve cada rol.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_rol` | INT | No | PK, FK → roles (CASCADE) |  |
| `id_permiso` | INT | No | PK, FK → permisos (CASCADE) |  |

#### `acciones_modulo`

Qué acciones (crear, editar, eliminar…) puede hacer cada rol en cada módulo.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id` | INT | No | PK |  |
| `id_rol` | INT | No | FK → roles (CASCADE) |  |
| `modulo` | VARCHAR(50) | No |  |  |
| `accion` | ENUM('crear','editar','eliminar') | No |  |  |

#### `usuarios`

Personas que usan el sistema; contraseña guardada con bcrypt.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_usuario` | INT | No | PK |  |
| `codigo_empleado` | VARCHAR(10) | Sí | Único |  |
| `nombre` | VARCHAR(120) | No |  |  |
| `correo` | VARCHAR(255) | No | Único |  |
| `password_hash` | VARCHAR(255) | No |  |  |
| `id_rol` | INT | Sí | FK → roles (SET NULL) |  |
| `estado` | TINYINT(1) | Sí |  |  |
| `ultimo_login` | DATETIME | Sí |  |  |
| `politica_datos_version` | VARCHAR(10) | Sí |  | Versión de la política de datos que autorizó; NULL = no ha autorizado |
| `politica_datos_aceptada_en` | DATETIME | Sí |  | Prueba de la autorización (Decreto 1377 de 2013) |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |

#### `password_reset_tokens`

Enlaces de recuperación de contraseña (un solo uso, con vencimiento).

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id` | INT | No | PK |  |
| `id_usuario` | INT | No | FK → usuarios (CASCADE) |  |
| `token` | CHAR(64) | No | Único | 32 bytes aleatorios en hexadecimal |
| `expires_at` | DATETIME | No |  |  |
| `usado` | TINYINT(1) | No |  |  |
| `created_at` | DATETIME | Sí |  |  |

### Clientes y pedidos

#### `clientes`

Marcas o empresas que encargan exhibidores.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_cliente` | INT | No | PK |  |
| `nombre` | VARCHAR(120) | No |  |  |
| `nit` | VARCHAR(20) | Sí | Único |  |
| `codigo_cliente` | VARCHAR(20) | Sí | Único |  |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |

#### `contactos_cliente`

Personas de contacto de cada cliente.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_contacto` | INT | No | PK |  |
| `id_cliente` | INT | No | FK → clientes (CASCADE) |  |
| `tipo` | ENUM('telefono','celular','correo','otro') | No |  |  |
| `valor` | VARCHAR(255) | No |  |  |
| `principal` | TINYINT(1) | Sí |  | 1 = contacto principal de ese tipo |

#### `direcciones_cliente`

Direcciones de cada cliente (1FN), una marcada como principal.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_direccion` | INT | No | PK |  |
| `id_cliente` | INT | No | FK → clientes (CASCADE) |  |
| `etiqueta` | VARCHAR(40) | Sí |  | Ej: Dirección 1, Bodega, Sede principal |
| `direccion` | VARCHAR(255) | No |  |  |
| `principal` | TINYINT(1) | Sí |  |  |

#### `pedidos`

Órdenes de pedido (OP) de un cliente.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_pedido` | INT | No | PK |  |
| `id_cliente` | INT | Sí | FK → clientes (SET NULL) |  |
| `fecha_pedido` | DATE | Sí |  |  |
| `estado` | ENUM('pendiente','en_proceso','entregado','cancelado') | No |  |  |
| `descripcion` | VARCHAR(255) | Sí |  |  |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |

#### `detalle_pedido`

Productos (ítems) de cada pedido.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_detalle` | INT | No | PK |  |
| `id_pedido` | INT | Sí | FK → pedidos (CASCADE) |  |
| `producto` | VARCHAR(120) | Sí |  |  |
| `cantidad` | INT | Sí |  |  |
| `estado` | ENUM('pendiente','en_produccion','listo','entregado') | No |  |  |
| `fecha_entrega_estimada` | DATE | Sí |  | Fecha de entrega propia de este ítem (puede diferir de los demás del pedido) |

#### `puntos_entrega_detalle`

Lugares de entrega de cada producto y la cantidad para cada uno.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_entrega` | INT | No | PK |  |
| `id_detalle` | INT | No | FK → detalle_pedido (CASCADE) |  |
| `direccion` | VARCHAR(255) | No |  |  |
| `cantidad` | INT | No |  |  |

### Proyectos y fases

#### `fases_estandar`

Plantilla de las 10 fases del proceso productivo.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_fase_estandar` | INT | No | PK |  |
| `nombre` | VARCHAR(120) | No |  |  |
| `descripcion` | TEXT | Sí |  |  |
| `orden` | TINYINT UNSIGNED | Sí |  | Orden sugerido de ejecución |
| `requiere_turno` | TINYINT(1) | No |  | 0 = fase de control manual (Diseño, Compra, Pintura por tercero): nunca recibe turnos de Programación |
| `categoria_equipo` | ENUM('maquinaria_pesada','equipo_mig','herramienta_electrica') | Sí |  | Categoría de maquinaria sugerida/requerida para esta fase; NULL = sin equipo obligatorio |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |

#### `proyectos`

Proyecto de fabricación; su estado se calcula a partir de sus fases.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_proyecto` | INT | No | PK |  |
| `nombre` | VARCHAR(255) | No |  |  |
| `objetivo` | VARCHAR(255) | Sí |  |  |
| `fecha_inicio` | DATE | Sí |  |  |
| `fecha_fin_estimada` | DATE | Sí |  |  |
| `id_usuario_responsable` | INT | Sí | FK → usuarios (SET NULL) |  |
| `id_pedido` | INT | Sí | FK → pedidos (SET NULL), Único |  |
| `prioridad` | ENUM('alta','media','baja') | No |  |  |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |
| `created_by` | INT | Sí | FK → usuarios (SET NULL) | Usuario que creó el proyecto |

#### `fases_proyecto`

Fases de cada proyecto; desde Corte se repiten por producto.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_fase_proyecto` | INT | No | PK |  |
| `id_proyecto` | INT | No | FK → proyectos (CASCADE) |  |
| `id_fase_estandar` | INT | No | FK → fases_estandar (RESTRICT) |  |
| `id_detalle_pedido` | INT | Sí | FK → detalle_pedido (CASCADE) | Ítem del pedido al que pertenece esta fase (NULL = fase única del proyecto: Diseño, Compra) |
| `id_usuario_asignado` | INT | Sí | FK → usuarios (SET NULL) | Responsable único de fases sin turno de planta (Diseño, Compra) |
| `fecha_inicio` | DATE | Sí |  |  |
| `fecha_fin` | DATE | Sí |  |  |
| `estado` | ENUM('pendiente','en_curso','completada','bloqueada') | No |  |  |
| `porcentaje_avance` | TINYINT UNSIGNED | Sí |  |  |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |

#### `historial_fases`

Cambios de estado de cada fase (quién y cuándo).

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_historial` | INT | No | PK |  |
| `id_fase_proyecto` | INT | No | FK → fases_proyecto (CASCADE) |  |
| `estado_anterior` | VARCHAR(50) | Sí |  |  |
| `estado_nuevo` | VARCHAR(50) | No |  |  |
| `porcentaje` | TINYINT UNSIGNED | Sí |  |  |
| `cambiado_por` | INT | Sí | FK → usuarios (SET NULL) |  |
| `cambiado_en` | DATETIME | Sí |  |  |
| `observacion` | TEXT | Sí |  |  |

#### `evidencias_fotograficas`

Fotos de evidencia ligadas a proyecto, fase o actividad.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_evidencia` | INT | No | PK |  |
| `id_proyecto` | INT | No | FK → proyectos (CASCADE) |  |
| `id_fase_proyecto` | INT | Sí | FK → fases_proyecto (SET NULL) | Fase a la que corresponde la foto (opcional) |
| `id_programacion` | INT | Sí | FK → programacion_planta (SET NULL) | Actividad/turno a la que corresponde la foto (opcional) |
| `archivo` | VARCHAR(255) | No | Único | Nombre generado en el servidor, no el original del usuario |
| `nombre_original` | VARCHAR(255) | Sí |  |  |
| `descripcion` | VARCHAR(255) | Sí |  |  |
| `id_autor` | INT | Sí | FK → usuarios (SET NULL) |  |
| `fecha` | DATETIME | No |  |  |

### Programación y tiempos

#### `programacion_planta`

Actividades (turnos) de planta: operario, fase, fecha y tiempos reales. Sus herramientas van en programacion_equipos.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_programacion` | INT | No | PK |  |
| `fecha` | DATE | No |  |  |
| `id_operario` | INT | Sí | FK → usuarios (SET NULL) |  |
| `id_proyecto` | INT | Sí | FK → proyectos (SET NULL) |  |
| `id_fase_proyecto` | INT | Sí | FK → fases_proyecto (SET NULL) | Fase del proyecto en ejecución en esta programación |
| `tiempo_estimado` | INT | Sí |  | En minutos |
| `tiempo_real` | INT | Sí |  | En minutos |
| `hora_inicio` | DATETIME | Sí |  | Se fija al iniciar la actividad |
| `hora_fin` | DATETIME | Sí |  | Se fija al completar o cancelar la actividad |
| `porcentaje_avance` | TINYINT UNSIGNED | No |  | % de avance de la actividad (100 al completar) |
| `estado` | ENUM('programado','en_proceso','completado','cancelado') | No |  |  |
| `observaciones` | TEXT | Sí |  |  |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |

#### `correcciones_tiempo`

Cada corrección de horas de una actividad, con su motivo.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_correccion` | INT | No | PK |  |
| `id_programacion` | INT | No | FK → programacion_planta (CASCADE) |  |
| `hora_inicio_anterior` | DATETIME | Sí |  |  |
| `hora_fin_anterior` | DATETIME | Sí |  |  |
| `tiempo_real_anterior` | INT | Sí |  |  |
| `hora_inicio_nueva` | DATETIME | No |  |  |
| `hora_fin_nueva` | DATETIME | No |  |  |
| `tiempo_real_nuevo` | INT | No |  |  |
| `motivo` | TEXT | No |  |  |
| `corregido_por` | INT | Sí | FK → usuarios (SET NULL) |  |
| `corregido_en` | DATETIME | Sí |  |  |

#### `sincronizaciones_actividad`

Acciones que la app móvil guardó sin conexión y envió después (SC-05): la hora del celular, la que quedó guardada y por qué se ajustó.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_sincronizacion` | INT | No | PK |  |
| `id_accion` | CHAR(36) | No | UNIQUE | UUID que la app le pone a cada acción: evita aplicarla dos veces |
| `id_programacion` | INT | No | FK → programacion_planta (CASCADE) |  |
| `accion` | ENUM | No |  | `iniciar`, `completar`, `avance` o `foto` |
| `hora_dispositivo` | DATETIME | Sí |  | Hora en que el operario tocó el botón (reloj del celular) |
| `hora_servidor` | DATETIME | No |  | Cuándo llegó al servidor |
| `hora_aplicada` | DATETIME | No |  | Hora que quedó guardada |
| `ajustada` | TINYINT(1) | No |  | 1 si la hora del celular no pasó la validación |
| `motivo` | VARCHAR(120) | Sí |  | Por qué se ajustó |
| `id_usuario` | INT | Sí | FK → usuarios (SET NULL) |  |
| `id_evidencia` | INT | Sí | FK → evidencias_fotograficas (SET NULL) | La foto creada, para responder igual si la app la reenvía |

#### `actividades`

Registro de tiempos por fase del modelo original; hoy los tiempos viven en programacion_planta.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_actividad` | INT | No | PK |  |
| `id_usuario` | INT | Sí | FK → usuarios (SET NULL) |  |
| `id_fase` | INT | No | FK → fases_proyecto (RESTRICT) |  |
| `hora_inicio` | DATETIME | No |  |  |
| `hora_fin` | DATETIME | Sí |  |  |
| `observacion` | TEXT | Sí |  |  |
| `created_at` | DATETIME | Sí |  |  |

#### `programacion_equipos`

Herramientas (máquinas o equipos) usadas en cada actividad: una actividad puede usar varias (SC-02).

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_programacion` | INT | No | PK, FK → programacion_planta (CASCADE) |  |
| `id_maquina` | INT | No | PK, FK → maquinaria (CASCADE) |  |

### Maquinaria y mantenimiento

#### `maquinaria`

Equipos de planta, con categoría, estado y responsable.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_maquina` | INT | No | PK |  |
| `nombre` | VARCHAR(120) | No |  |  |
| `codigo` | VARCHAR(20) | Sí | Único |  |
| `categoria` | ENUM('maquinaria_pesada','equipo_mig','herramienta_electrica') | Sí |  |  |
| `marca` | VARCHAR(80) | Sí |  |  |
| `referencia` | VARCHAR(80) | Sí |  |  |
| `serial` | VARCHAR(80) | Sí |  |  |
| `descripcion` | VARCHAR(255) | Sí |  |  |
| `ubicacion` | VARCHAR(100) | Sí |  |  |
| `estado` | ENUM('activa','inactiva','en_mantenimiento','sin_asignar','guardada','dado_de_baja') | No |  |  |
| `id_responsable` | INT | Sí | FK → usuarios (SET NULL) | Usuario encargado del equipo |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |

#### `mantenimientos`

Mantenimientos programados y realizados de cada equipo.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_mantenimiento` | INT | No | PK |  |
| `id_maquina` | INT | No | FK → maquinaria (RESTRICT) |  |
| `fecha` | DATE | No |  |  |
| `tipo` | ENUM('preventivo','correctivo','predictivo','calibracion') | No |  |  |
| `descripcion` | TEXT | Sí |  |  |
| `realizado_por` | INT | Sí | FK → usuarios (SET NULL) |  |
| `estado` | ENUM('programado','realizado') | No |  | programado: fecha es la prevista; realizado: fecha es la de ejecución |
| `created_at` | DATETIME | Sí |  |  |
| `updated_at` | DATETIME | Sí |  |  |

### Alertas y auditoría

#### `notificaciones_atendidas`

Alertas que cada usuario marcó como atendidas.

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_usuario` | INT | No | PK, FK → usuarios (CASCADE) |  |
| `clave` | VARCHAR(60) | No | PK |  |
| `atendida_en` | DATETIME | Sí |  |  |

#### `bitacora_auditoria`

Auditoría de cambios en usuarios y maquinaria (antes/después).

| Campo | Tipo | Nulo | Llave | Descripción |
|---|---|---|---|---|
| `id_bitacora` | INT | No | PK |  |
| `entidad` | ENUM('usuario','maquinaria') | No |  |  |
| `id_registro` | INT | No |  | Sin FK a propósito: el historial de un equipo eliminado debe seguir consultable |
| `nombre_registro` | VARCHAR(150) | Sí |  | Nombre al momento del cambio, por si el registro se elimina |
| `accion` | ENUM('crear','editar','estado','contrasena','eliminar') | No |  |  |
| `cambios` | JSON | No |  | { campo: { antes, despues } } — solo los campos que cambiaron |
| `detalle` | VARCHAR(255) | Sí |  |  |
| `id_autor` | INT | Sí | FK → usuarios (SET NULL) |  |
| `fecha` | DATETIME | No |  |  |

# ARQUITECTURA

**Arquitectura en capas (3 capas) con API REST.** Es el mismo patrón de la versión 1, ahora construido:

| Capa | Tecnología | Responsabilidad |
|---|---|---|
| Presentación | React (web y app móvil) | Mostrar información, validar formularios, ocultar lo que el rol no puede hacer |
| Lógica de negocio | Node.js + Express | Autenticación, permisos por acción, reglas de planta, cálculo de avance y tiempos, reportes |
| Datos | MySQL | Guardar la información con integridad referencial |

**¿Cómo se comunican?** El frontend nunca accede a la base de datos. Llama a la API con un token JWT, la API valida el token y el permiso del rol, aplica las reglas de negocio y es la única que consulta MySQL, siempre con consultas parametrizadas.

```mermaid
flowchart LR
    U["Usuario<br/>navegador o app móvil"] -- HTTPS --> F["Presentación<br/>React"]
    F -- "JSON + JWT" --> A["Lógica de negocio<br/>Express: rutas → permisos → controladores"]
    A -- "SQL parametrizado" --> D[("Datos<br/>MySQL 8")]
    A --> C["Correo (Nodemailer)"]
    A --> FT[["Fotos de evidencia<br/>(disco)"]]
```

## Diagrama de componentes

```mermaid
flowchart TB
    subgraph Frontend["Frontend (React)"]
        P["pages/<br/>una página por módulo"]
        CO["components/<br/>layout, dashboard, programacion, evidencias, ui"]
        SV["api/<br/>un servicio axios por módulo"]
        RT["router/<br/>ProtectedRoute, RoleRoute"]
        P --> CO
        P --> SV
        RT --> P
    end
    subgraph Backend["Backend (Express)"]
        MW["middlewares/<br/>verifyToken, requireModulo, requireAccion, requireAdmin, límites"]
        RO["routes/<br/>14 archivos"]
        CT["controllers/<br/>15 archivos"]
        UT["utils/<br/>errores, bitácora, fechas, evidencias, exportarReporte, importProgramacion"]
        DB["config/db.js<br/>pool mysql2"]
        MW --> RO --> CT --> UT
        CT --> DB
    end
    SV -- "HTTP /api" --> MW
    DB --> MY[("MySQL")]
```

El detalle (despliegue con Caddy, integración continua, recorrido de una petición) está en [`../arquitectura.md`](../arquitectura.md).

# ACTORES DEL SISTEMA

La versión 1 hablaba de "administrador, supervisor y operario". El sistema usa los **cargos reales de Macromet**, y cada uno ve solo sus módulos:

| Rol | Módulos que ve |
|---|---|
| Gerente General | Todos |
| Administrador Sistema | Todos, más Administración (roles, permisos, bitácora) |
| Coordinador de Producción | Dashboard, Proyectos, Pedidos, Programación, Reportes |
| Coordinador de Planta | Dashboard, Proyectos, Maquinaria, Mantenimientos, Programación, Reportes |
| Ejecutivo Comercial | Dashboard, Proyectos (solo lectura), Pedidos, Clientes |
| Consultor Estrategia | Dashboard, Proyectos, Pedidos, Clientes |
| Jefe de Almacén | Dashboard, Maquinaria, Mantenimientos |
| Administrativo | Dashboard, Pedidos, Clientes, Usuarios |
| Operario | Dashboard y Programación, **solo con sus propias actividades** (SC-03: el servidor no le entrega las de otros operarios) |

Además, en cada módulo se definen las **acciones** que cada rol puede hacer (crear, editar, eliminar), desde Administración. El servidor las valida en cada petición.

# REQUISITOS FUNCIONALES

Estado al 1 dic 2026. El detalle y la evidencia de cada uno están en [`../requisitos/lista-chequeo-requisitos.md`](../requisitos/lista-chequeo-requisitos.md). RF-17 (costo de mano de obra) salió del alcance del MVP.

| ID | Módulo | Requisito | Prioridad | Estado |
|---|---|---|---|---|
| RF-01 | Usuarios y seguridad | Autenticar usuarios con credenciales y emitir token JWT con vencimiento | Alta | Hecho |
| RF-02 | Usuarios y seguridad | Crear, consultar, editar y desactivar usuarios | Alta | Hecho |
| RF-03 | Usuarios y seguridad | Gestionar roles/cargos de Macromet y asignarlos a usuarios | Alta | Hecho |
| RF-04 | Usuarios y seguridad | Restringir funciones y datos según el rol del usuario | Alta | Hecho |
| RF-05 | Usuarios y seguridad | Cerrar sesión y recuperar o cambiar contraseña | Media | Hecho |
| RF-06 | Clientes y pedidos | Crear, consultar, editar y desactivar clientes | Alta | Hecho |
| RF-07 | Clientes y pedidos | Registrar pedidos / OP asociados a un cliente, con fecha de entrega y estado | Alta | Hecho |
| RF-08 | Clientes y pedidos | Buscar y filtrar pedidos por cliente, estado, fecha y número de OP | Media | Hecho |
| RF-09 | Proyectos y fases | Crear, consultar, editar y cerrar proyectos vinculados a un pedido | Alta | Hecho |
| RF-10 | Proyectos y fases | Definir las fases de producción de cada proyecto, con orden y responsable | Alta | Hecho |
| RF-11 | Proyectos y fases | Actualizar el estado de cada fase (pendiente, en proceso, finalizada) | Alta | Hecho |
| RF-12 | Proyectos y fases | Mostrar en tiempo real el estado y % de avance de cada proyecto | Alta | Hecho |
| RF-13 | Proyectos y fases | Consulta de avance en solo lectura para Asesor Comercial y gerencia | Media | Hecho |
| RF-14 | Actividades y tiempos | Registrar actividades asignadas a proyecto, fase y trabajador | Alta | Hecho |
| RF-15 | Actividades y tiempos | Registrar hora de inicio y fin (o horas dedicadas) de cada actividad | Alta | Hecho |
| RF-16 | Actividades y tiempos | Calcular horas de mano de obra por actividad, trabajador, OP y proyecto | Alta | Hecho |
| RF-18 | Actividades y tiempos | Corregir registros de tiempo solo con rol autorizado, con trazabilidad | Media | Hecho |
| RF-19 | Actividades y tiempos | Impedir registros de tiempo solapados o con horas inválidas | Media | Hecho |
| RF-20 | Programación de planta | Programar actividades asignando personal, máquina y fechas | Alta | Hecho |
| RF-21 | Programación de planta | Ver programación por día y semana y advertir conflictos | Media | Hecho |
| RF-22 | Maquinaria y mantenimiento | Crear, consultar, editar y dar de baja maquinaria | Alta | Hecho |
| RF-23 | Maquinaria y mantenimiento | Registrar mantenimientos preventivos y correctivos por máquina | Alta | Hecho |
| RF-24 | Maquinaria y mantenimiento | Programar mantenimientos futuros y listar los próximos a vencer | Media | Hecho |
| RF-25 | Evidencia fotográfica | Adjuntar fotografías a actividad, fase o proyecto | Media | Hecho |
| RF-26 | Evidencia fotográfica | Galería de fotos del proyecto ordenada por fecha con autor | Baja | Hecho |
| RF-27 | Alertas | Generar alertas por tiempo excedido, retraso de fase o mantenimiento próximo/vencido | Media | Hecho |
| RF-28 | Alertas | Mostrar alertas a los roles responsables y marcarlas como atendidas | Media | Hecho |
| RF-29 | Reportes | Reportes de horas, avance y mantenimientos con filtros | Alta | Hecho |
| RF-30 | Reportes | Exportar reportes a Excel y PDF | Media | Hecho |
| RF-31 | Reportes | Tablero con indicadores clave de producción | Media | Hecho |

# REQUISITOS NO FUNCIONALES

| ID | Módulo | Requisito | Prioridad | Estado |
|---|---|---|---|---|
| RNF-01 | Seguridad | Toda ruta protegida exige un token JWT válido y no vencido | Alta | Hecho |
| RNF-02 | Seguridad | Contraseñas almacenadas con hash seguro (por ejemplo BCrypt) | Alta | Hecho |
| RNF-03 | Seguridad | Comunicación cliente-servidor por HTTPS | Alta | Pendiente |
| RNF-04 | Seguridad | Autorización por rol (RBAC) aplicada en el servidor | Alta | Hecho |
| RNF-05 | Seguridad | Validar entradas en servidor y usar consultas parametrizadas | Alta | Hecho |
| RNF-06 | Seguridad | Manejo centralizado de errores sin exponer detalles internos | Media | Hecho |
| RNF-07 | Cumplimiento legal | Tratamiento de datos personales conforme a la Ley 1581 de 2012 | Alta | Hecho |
| RNF-08 | Rendimiento | Consultas habituales en 2 s o menos en el 95 % de los casos | Media | Hecho |
| RNF-09 | Rendimiento | Soportar al menos 30 usuarios concurrentes | Media | Hecho |
| RNF-10 | Rendimiento | Diseño modular para agregar módulos sin reescribir los existentes | Baja | Hecho |
| RNF-11 | Usabilidad | Interfaz responsive en computador, tableta y celular | Alta | Hecho |
| RNF-12 | Usabilidad | Registrar inicio o fin de actividad en máximo 3 pasos | Media | Hecho |
| RNF-13 | Usabilidad | Interfaz y mensajes en español con terminología de Macromet | Media | Hecho |
| RNF-14 | Usabilidad | Diseño coherente y criterios básicos de accesibilidad | Media | Hecho |
| RNF-15 | Disponibilidad | Disponibilidad del 99 % en horario laboral de planta | Media | Pendiente |
| RNF-16 | Disponibilidad | Copia de seguridad periódica y procedimiento de restauración | Alta | Hecho |
| RNF-17 | Disponibilidad | Integridad referencial entre pedidos, proyectos, fases, actividades y usuarios | Alta | Hecho |
| RNF-18 | Mantenibilidad | Backend con arquitectura por capas | Alta | Hecho |
| RNF-19 | Mantenibilidad | API REST documentada con OpenAPI / Swagger y respuestas en JSON | Media | Hecho |
| RNF-20 | Mantenibilidad | Código en GitHub con ramas por integrante y Pull Requests a develop | Media | Hecho |
| RNF-21 | Portabilidad | Desplegable en la nube y compatible con navegadores modernos | Media | En parte (verificar) |
| RNF-22 | Calidad | Bitácora de auditoría de cambios críticos (tiempos, estados, usuarios) | Media | Hecho |

RNF-03 (HTTPS) y RNF-15 (disponibilidad) dependen de desplegar en un servidor. RNF-21 está en parte: la configuración de producción está lista, pero aún no se ha desplegado. Ver [`../vision-cierre-t6.md`](../vision-cierre-t6.md).

# CASOS DE USO

## Diagrama de casos de uso

```mermaid
flowchart LR
    GG(["Gerente General /<br/>Administrador Sistema"])
    CP(["Coordinador de<br/>Producción / Planta"])
    EC(["Ejecutivo Comercial"])
    JA(["Jefe de Almacén"])
    OP(["Operario"])
    subgraph Asteron
        CU1((CU-01 Iniciar sesión))
        CU3((CU-03 Gestionar usuarios))
        CU4((CU-04 Roles y permisos))
        CU5((CU-05 Gestionar clientes))
        CU6((CU-06 Registrar pedido))
        CU7((CU-07 Crear proyecto))
        CU8((CU-08 Cambiar estado de fase))
        CU9((CU-09 Programar actividad))
        CU11((CU-11 Iniciar y completar actividad))
        CU18((CU-18 Consultar mis actividades))
        CU12((CU-12 Corregir tiempos))
        CU13((CU-13 Registrar mantenimiento))
        CU14((CU-14 Subir evidencia))
        CU16((CU-16 Reportes))
    end
    GG --- CU3 & CU4 & CU16
    CP --- CU7 & CU8 & CU9 & CU12 & CU16
    EC --- CU5 & CU6
    JA --- CU13
    OP --- CU11 & CU14 & CU18
    GG & CP & EC & JA & OP --- CU1
```

## Resumen de casos de uso

| CU | Nombre | Actores | Qué hace | Reglas que valida el sistema |
|---|---|---|---|---|
| CU-01 | Iniciar sesión | Todos | Correo y contraseña → token JWT de 8 h | Usuario activo; 10 intentos fallidos cada 15 min como máximo; si no ha autorizado la política de datos, debe hacerlo antes de continuar |
| CU-02 | Recuperar contraseña | Todos | Envía un enlace al correo y permite fijar una nueva contraseña | Enlace de un solo uso y con vencimiento; 5 solicitudes por hora |
| CU-03 | Gestionar usuarios | Gerente, Administrativo, Admin. Sistema | Crear, editar y desactivar usuarios | Correo único; código de empleado automático (`EMP-NNN`); cada cambio queda en la bitácora |
| CU-04 | Gestionar roles y permisos | Administrador Sistema | Crear roles y definir módulos y acciones por rol | Solo el rol Administrador Sistema |
| CU-05 | Gestionar clientes | Ejecutivo Comercial, Administrativo, Gerente | Registrar clientes con varias direcciones y contactos | NIT y código únicos, una dirección principal |
| CU-06 | Registrar pedido | Ejecutivo Comercial, Coord. Producción, Administrativo | Pedido con varios productos y varios puntos de entrega | La suma de las cantidades por punto de entrega es igual a la cantidad del producto; no se aceptan fechas pasadas |
| CU-07 | Crear proyecto desde un pedido | Coord. Producción, Gerente | Crea el proyecto y genera sus fases | Diseño y Compra una vez por proyecto; desde Corte, una vez por producto |
| CU-08 | Cambiar el estado de una fase | Coordinadores, responsable de la fase | Lista o Kanban: pendiente → en curso → completada | Una fase de planta sin actividades no pasa a "en curso"; el historial queda registrado |
| CU-09 | Programar actividad | Coordinadores | Asigna operario, máquina, fase y fecha | Ver el detalle abajo |
| CU-10 | Importar programación | Coordinadores | Carga actividades desde Excel o CSV | Las mismas reglas de CU-09, fila por fila |
| CU-11 | Iniciar, ajustar el avance y completar actividad | Operario (solo las suyas), Coordinadores | Al **iniciar**, el operario responde "¿Qué herramientas vas a usar?": busca, filtra por categoría y elige **una o varias**; mientras está en curso **ajusta el avance** (SC-04); luego completa | Al menos una herramienta de la categoría de la fase; todas usables y libres (se bloquean en una transacción; máximo 10); el servidor toma la hora y calcula el tiempo real; el avance de la fase se recalcula solo. El avance va de 0 a 99 % (el 100 % es completar) y solo en actividades en curso. Ver [`../cambios/equipo-al-iniciar.md`](../cambios/equipo-al-iniciar.md), [`../cambios/varias-herramientas.md`](../cambios/varias-herramientas.md) y [`../cambios/avance-operario.md`](../cambios/avance-operario.md) |
| CU-12 | Corregir tiempos | Coordinadores con permiso de edición | Ajusta la hora de inicio o fin de una actividad completada | Motivo obligatorio, sin solapar otras actividades del operario; queda registrado en `correcciones_tiempo` |
| CU-13 | Registrar mantenimiento | Jefe de Almacén, Coord. Planta | Programar o registrar un mantenimiento | Uno programado no puede tener fecha pasada; el correctivo detiene la máquina cuando se realiza |
| CU-14 | Subir evidencia fotográfica | Operario de la actividad, responsable de la fase, Coordinadores | Foto ligada a proyecto, fase o actividad | Solo JPG, PNG o WEBP de hasta 5 MB, validados por su contenido y no por la extensión |
| CU-15 | Consultar y atender alertas | Todos, según sus módulos | Campana con alertas calculadas al momento | Cada usuario ve solo las alertas de sus módulos |
| CU-16 | Generar y exportar reportes | Gerente, Coordinadores | Horas, avance y mantenimientos con filtros | Exportación a Excel y PDF |
| CU-17 | Consultar la bitácora | Administrador Sistema | Quién cambió qué y cuándo, en usuarios y maquinaria | Las contraseñas nunca se guardan |
| CU-18 | Consultar mis actividades | Operario | Ve en Programación ("Mis actividades") y en el Dashboard solo las actividades asignadas a él, en las vistas Pendientes, día, semana y mes | El servidor filtra por `id_operario`; las herramientas o correcciones de una actividad ajena responden 404 o vacío. Coordinadores ven toda la planta y quien sigue proyectos ve todas las de una fase. Ver [`../cambios/operario-solo-sus-actividades.md`](../cambios/operario-solo-sus-actividades.md) |

## Caso de uso detallado: CU-09 Programar actividad

| | |
|---|---|
| **Actores** | Coordinador de Producción, Coordinador de Planta (o cualquier rol con la acción `crear` en Programación) |
| **Descripción** | Asignar a un operario, y si la fase lo requiere a una máquina, una actividad sobre una fase de un proyecto en una fecha. |
| **Precondiciones** | Sesión iniciada con permiso; el proyecto existe y tiene fases de planta. |
| **Poscondiciones** | La actividad queda `programado` y aparece en la vista de pendientes y en el día elegido; el avance de la fase se recalcula. |
| **Frecuencia** | Alta (todos los días) |

**Flujo normal**

| Paso | Actor | Sistema |
|---|---|---|
| 1 | Pulsa "Programar actividad" | Abre el formulario con la fecha de hoy |
| 2 | Elige la fecha | Consulta la disponibilidad y quita de la lista a los operarios y máquinas ocupados ese día |
| 3 | Busca y elige el proyecto | Carga solo las fases que se programan por turno, indicando a qué producto pertenece cada una |
| 4 | Elige la fase y el operario | **No se asigna equipo:** el formulario indica que la máquina o herramienta la elige el operario al iniciar (CU-11) |
| 5 | Pulsa "Programar actividad" | Vuelve a validar todo en el servidor, guarda y muestra "Actividad programada" |

**Flujos alternativos y excepciones** (mensajes reales del servidor)

| Caso | Respuesta |
|---|---|
| Fecha pasada | 400 "No se puede programar una actividad en una fecha pasada" |
| Proyecto sin fase elegida | 400 "Selecciona la fase específica del proyecto" |
| Fase de control manual (Diseño, Compra, Pintura) | 400 "Esa fase no se programa desde Programación de planta" |
| Fase ya completada | 409 "Esa fase ya está completada; no admite nuevas actividades" |
| Se envía un equipo al programar (por la API) | 400 "El equipo no se asigna al programar: lo elige el operario al iniciar la actividad" |
| Operario ocupado ese día | 409 "El operario ya tiene una actividad asignada ese día" |
| Operario con una actividad en curso (de cualquier fecha) | 409 "El operario tiene una actividad en curso; debe terminarla antes de programarle otra" |
| Error inesperado | 500 con un mensaje genérico y un código de referencia; nunca muestra SQL |

# HISTORIAS DE USUARIO

Las 28 historias de usuario de la planeación, con sus criterios de aceptación, están en [`../gestion/historias-usuario.md`](../gestion/historias-usuario.md). Abajo se conservan las 8 historias del análisis inicial.

Cada historia de usuario está redactada siguiendo el estándar:

**Como \[rol], quiero \[acción], para \[beneficio].**

Estas historias representan las necesidades reales de los actores dentro de Macromet.

**HU001 – Registrar actividad**

**Como** operario,
 **quiero** operario debe registrar las actividades que realizo durante el turno,
 **para** que el sistema lleve control en tiempo real del avance del proyecto.

Criterio de aceptacion:

**HU002 – Controlar tiempos de mano de obra**

**Como** soldador,
 **quiero** iniciar y finalizar el tiempo de cada tarea,
 **para** obtener un cálculo exacto de las horas trabajadas por actividad.

**HU003 – Consultar avance del proyecto**

**Como** coordinador de producción,
 **quiero** visualizar el estado general y el progreso de cada fase,
 **para** verificar si el cronograma se está cumpliendo correctamente.

**HU004 – Subir registro fotográfico**

**Como** operario,
 **quiero** subir fotografías como evidencia del trabajo realizado,
 **para** asegurar la trazabilidad y demostrar la calidad del proceso.

**HU005 – Registrar mantenimiento**

**Como** supervisor,
 **quiero** registrar los mantenimientos preventivos y correctivos,
 **para** llevar un historial actualizado que evite daños o fallas críticas en la maquinaria.

**HU006 – Recibir alertas de mantenimiento**

**Como** administrador,
 **quiero** recibir notificaciones sobre mantenimientos próximos,
 **para** planear paradas sin afectar el flujo de producción.

**HU007 – Generar reporte de producción**

**Como** gerente general,
 **quiero** generar un reporte consolidado de producción,
 **para** evaluar el desempeño de la planta y los tiempos de entrega.

**HU008 – Exportar información**

**Como** administrador,
 **quiero** exportar reportes en PDF o Excel,
 **para** facilitar auditorías internas y presentaciones ejecutivas.

# MÉTODOS DE RECOLECCIÓN DE INFORMACIÓN

Entrevistas:

- Se entrevistó a coordinadora de producción y gerente general para conocer problemáticas como:
- Pérdida de información.
- Registro manual.
- Dificultades para medir tiempos reales.
- Falta de trazabilidad en fases de producción.

Observación Directa

Se realizó observación en planta para identificar cómo se ejecutan los procesos:

soldadura, doblado, pulido, armado y acabados.

Esto permitió detectar actividades repetitivas o manuales que pueden automatizarse.

Revisión Documental

Se revisaron:

• planillas físicas de control

• formatos de mantenimiento (solo guardan facturas)

• registros fotográficos almacenados en WhatsApp o carpetas manuales.

Análisis de Procesos

Se analizaron los flujos reales de producción y mantenimiento para entender:

• dónde se generan retrasos

• qué tareas son críticas

• dónde falta control

• qué procesos dependen de supervisión manual

# CONCLUSIÓN

Asteron pasó de una propuesta de 5 módulos a un sistema de 12 módulos que cubre el ciclo del pedido hasta el despacho. Cumple los 30 requisitos funcionales del alcance y 49 de los 52 requisitos en total.

Los tres pendientes (HTTPS, disponibilidad y despliegue en la nube) dependen de contratar un servidor. Están planeados para T7 en [`../vision-cierre-t6.md`](../vision-cierre-t6.md), junto con la deuda técnica priorizada en [`../deuda-tecnica.md`](../deuda-tecnica.md).
