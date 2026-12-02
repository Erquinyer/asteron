# Solicitud de cambio SC-02 · Buscar herramientas y usar varias en una actividad

| | |
|---|---|
| **Fecha** | 1 dic 2026 |
| **Solicita** | Gabriel Leal (Product Owner), tras probar SC-01 con un operario |
| **Módulo** | Programación de planta |
| **Depende de** | [SC-01](equipo-al-iniciar.md): el operario elige el equipo al iniciar |
| **Requisitos afectados** | RF-14, RF-20, RNF-12, RNF-17 |
| **Estado** | Implementado (PR #55 y #56) |
| **Jira** | [SCRUM-39](https://asteron-macromet.atlassian.net/browse/SCRUM-39) |

## 1. Qué se pide

1. **Encontrar la herramienta más fácil:** con ~40 equipos, la lista del modal "¿Qué herramienta vas a usar?" era larga. Se pide una **barra de búsqueda** y **filtros**.
2. **Varias herramientas por actividad:** en la planta, una actividad puede usar más de una herramienta (por ejemplo, Lijado con una pulidora y un taladro). Hasta ahora solo se podía elegir una.

## 2. Viabilidad

| Aspecto | Resultado |
|---|---|
| **Búsqueda y filtros** | Solo interfaz: la lista ya llega completa del servidor. Sin riesgo. |
| **Varias herramientas** | Requiere **cambio de esquema**: la actividad guardaba un solo equipo (`programacion_planta.id_maquina`). Varias herramientas en una sola columna romperían la **1FN**. Se crea la tabla intermedia **`programacion_equipos`** (actividad ↔ equipo, N:M), con el mismo patrón que `direcciones_cliente` y `puntos_entrega_detalle`. |
| **Datos existentes** | La migración copia el equipo de cada actividad a la tabla nueva **antes** de quitar la columna: no se pierde historial. Probada sobre la base de desarrollo (3 actividades copiadas) y repetida sin efecto adicional. |
| **Infraestructura** | Sin cambios: ni servicios, ni variables, ni puertos. |

```mermaid
erDiagram
    programacion_planta ||--o{ programacion_equipos : "usa (CASCADE)"
    maquinaria ||--o{ programacion_equipos : "se usa en (CASCADE)"
    programacion_equipos {
        int id_programacion PK,FK
        int id_maquina PK,FK
    }
```

## 3. Decisiones

| # | Decisión | Por qué |
|---|---|---|
| D1 | **`programacion_equipos`** es la **única** fuente de los equipos de una actividad. Se elimina `programacion_planta.id_maquina` | Una sola fuente de verdad: no hay dos lugares que puedan contradecirse |
| D2 | Si la fase exige una categoría, **al menos una** de las herramientas debe ser de ella. Las demás pueden ser de **cualquier categoría** | Cubre el caso real (en Soldadura MIG la soldadora y además una pulidora) sin perder la regla de cada fase |
| D3 | **Todas** deben estar usables y libres (ni en curso en otra actividad ni reservadas ese día). Se bloquean **todas** con `SELECT … FOR UPDATE` **en orden de id** | El orden fijo evita que dos inicios simultáneos se bloqueen mutuamente |
| D4 | Máximo **10** herramientas por actividad | Un límite razonable que protege la API de peticiones abusivas |
| D5 | El modal abre **filtrado por la categoría de la fase** y **solo con las disponibles**; se puede pasar a "Todas" y mostrar las no disponibles con su motivo | Lo más común queda a la vista; lo demás, a un clic |
| D6 | Una actividad que **vuelve a "programado"** pierde sus herramientas | Una actividad programada no tiene equipos (SC-01) |
| D7 | La API acepta `id_maquinas` (lista) y, por compatibilidad, `id_maquina` (una) | No rompe a un cliente viejo, como una app móvil sin actualizar |

## 4. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| **Pérdida de datos al quitar la columna** | La migración copia primero (`INSERT IGNORE … SELECT`) y solo después quita la columna. Es idempotente y `pnpm migrar` la corre en orden. **Respaldo antes de aplicarla** (se hizo en desarrollo) |
| **Bloqueo mutuo** (dos operarios eligen las mismas herramientas en distinto orden) | Las filas se bloquean siempre en orden de `id_maquina` |
| **Consultas que leían la columna vieja** (tablero, Maquinaria, Programación, seed) | Todas pasan a `programacion_equipos` con un fragmento SQL compartido (`utils/equiposActividad.js`). Probado contra MySQL real: tablero 200, "en uso" correcto |
| **La migración anterior (`migrate_equipo_al_iniciar.js`) usa la columna** | Ahora revisa si la columna existe y, si no, se salta |
| **Conteo de "en uso hoy" en Maquinaria** | Se aprovechó para corregir dos detalles: (1) el `JOIN` anterior multiplicaba filas e **inflaba el conteo de mantenimientos**; ahora es una subconsulta. (2) Una actividad **en curso** cuenta como uso aunque su fecha sea de otro día (misma regla que la disponibilidad) |
| **Un operario no encuentra la herramienta** | Búsqueda por nombre, código o ubicación, sin importar tildes ni mayúsculas; filtros por categoría con la cantidad disponible de cada una |

## 5. Impacto por componente

| Componente | Cambio |
|---|---|
| `Data Base/asteron_v2.sql` | Tabla `programacion_equipos`; `programacion_planta` sin `id_maquina` (índice `idx_fecha`) |
| `backend/scripts/migrate_equipos_actividad.js` | **Nueva**: crea la tabla, copia los equipos y quita la columna (idempotente) |
| `backend/src/utils/equiposActividad.js` | **Nuevo**: columnas `maquina` (texto) y `equipos` (lista JSON) para cualquier consulta de actividades |
| `programacion.controller.js` | `verificarEquipos` (varias, bloqueo en orden); `updateEstado` guarda la lista; `getEquipos` devuelve todas con su categoría, `maximo` y `seleccionados`; consultas de lectura con `equiposActividad` |
| `dashboard.controller.js`, `maquinaria.controller.js` | Leen `programacion_equipos` |
| `IniciarActividadModal.jsx` | Búsqueda, filtros por categoría, "mostrar no disponibles", selección múltiple con resumen |
| `Programacion.jsx`, `PlantToday.jsx`, `ActivityDetailModal.jsx` | Envían y muestran varias herramientas |
| Pruebas | Backend 405 (incluye varias herramientas, regla de categoría, ocupadas, máximo, bloqueo en orden); frontend 63 (8 del modal); E2E con búsqueda y casilla |

## 6. Cambios en los requisitos

| Requisito | Cambio |
|---|---|
| **RF-14** Registrar actividades | Una actividad registra **una o varias** herramientas usadas |
| **RF-20** Programar actividades | Sin cambio en la programación; al iniciar, el operario elige una o varias |
| **RNF-12** Inicio en máximo 3 pasos | Iniciar → buscar o marcar → confirmar (3 pasos) |
| **RNF-17** Integridad referencial | Nueva tabla con dos llaves foráneas (CASCADE) y llave primaria compuesta, que impide repetir la misma herramienta en una actividad |

## 7. Cómo revertir

1. Restaurar el respaldo previo a la migración, o recrear la columna con `ALTER TABLE programacion_planta ADD id_maquina INT NULL` y copiar **una** herramienta por actividad desde `programacion_equipos`.
2. Revertir los merges de la rama.

Si una actividad tenía varias herramientas, solo se puede conservar una.
