# Solicitud de cambio SC-01 · El operario elige el equipo al iniciar la actividad

| | |
|---|---|
| **Fecha** | 1 dic 2026 |
| **Solicita** | Gabriel Leal (Product Owner), por necesidad de la planta de Macromet |
| **Módulo** | Programación de planta |
| **Requisitos afectados** | RF-20, RF-14, RF-15, RF-04, RNF-04, RNF-12 |
| **Estado** | Implementado (PR #51 y #52). **Revisión 2** (1 dic 2026, rama `gabriel/equipo-solo-operario`): la coordinación ya no asigna ni sugiere equipo |
| **Jira** | [SCRUM-38](https://asteron-macromet.atlassian.net/browse/SCRUM-38) |

## 1. Qué se pide

**Antes:** el coordinador de planta creaba la actividad y asignaba la máquina o herramienta. En las fases que la exigen (Corte, Doblez, Soldadura, Lijado y Ensamble) era obligatoria. El operario no podía iniciar ni completar nada: solo veía su actividad.

**Ahora:** el **operario**, al **iniciar** su actividad, responde **"¿Qué herramienta vas a usar?"** y elige el equipo. **La coordinación ya no asigna equipo al programar** (revisión 2: en la primera versión podía sugerir uno; se quitó a pedido del Product Owner). Tampoco se asigna en la carga masiva desde Excel o CSV.

```mermaid
flowchart LR
    subgraph Antes
        A1["Coordinador programa<br/>operario + EQUIPO + fase + fecha"] --> A2["Coordinador inicia"] --> A3["Coordinador completa"]
    end
    subgraph Ahora
        B1["Coordinador programa<br/>operario + fase + fecha<br/>(sin equipo)"] --> B2["Operario pulsa Iniciar"]
        B2 --> B3{"¿La fase usa equipo?"}
        B3 -- sí --> B4["¿Qué herramienta vas a usar?<br/>elige de su categoría"]
        B3 -- no --> B5["En proceso"]
        B4 --> B5 --> B6["Operario completa"]
    end
```

## 2. Viabilidad

| Aspecto | Resultado |
|---|---|
| **Base de datos** | Viable **sin cambios de esquema**: `programacion_planta.id_maquina` ya permitía vacío (NULL). No hace falta migración. |
| **Infraestructura** | Sin cambios: no hay servicios nuevos, variables de entorno ni puertos. El despliegue (Docker, Caddy) queda igual. |
| **Inventario de equipos** | Hay suficientes equipos usables por categoría: maquinaria pesada 16, equipo MIG 6 (2 activos + 4 sin asignar), herramienta eléctrica 12. |
| **Datos existentes** | Las actividades que seguían *programadas* con un equipo del flujo anterior lo pierden con la migración `migrate_equipo_al_iniciar.js` (idempotente; se incluye en `pnpm migrar`). Las iniciadas, completadas y canceladas conservan el suyo, que es el que realmente se usó. |
| **App móvil** | Funciona igual: el operario puede iniciar desde el celular, que es donde más sentido tiene. |

## 3. Decisiones tomadas

| # | Decisión | Por qué |
|---|---|---|
| D1 | Al programar **no se asigna equipo**: el formulario no lo pide, la API responde 400 si se envía `id_maquina` al crear o editar, y la carga masiva no tiene columna de equipo | Una sola persona decide el equipo: quien lo va a usar y conoce su estado real en ese momento. *(Revisión 2: en la primera versión era opcional y quedaba "sugerido")* |
| D2 | Al iniciar, si la fase tiene categoría de equipo (o la actividad no tiene fase), **es obligatorio elegir uno**. Si no tiene categoría (Control de calidad, Despacho), no se pregunta | Mantiene la regla de negocio de cada fase y no agrega pasos donde no hacen falta |
| D3 | El equipo elegido debe ser de la **categoría de la fase**, estar **usable** (`activa` o `sin_asignar`) y **libre**: ni en uso en otra actividad ni reservado ese día para otra | Que no se use una cizalla en Soldadura MIG, ni una máquina en mantenimiento, ni la que el coordinador reservó para otra persona |
| D4 | El **operario asignado** puede **iniciar** (si está programada) y **completar** (si está en curso) **solo sus actividades**. Editar, cancelar, reprogramar y eliminar siguen siendo de la coordinación | Es el mínimo permiso necesario para el flujo. Además cumple mejor RNF-12, porque quien registra el tiempo es quien trabaja |
| D5 | El operario **no puede completar una actividad que no inició** | Si no, podría enviar un tiempo real inventado (el servidor solo usa el tiempo enviado cuando no hay hora de inicio) |

## 4. Riesgos y cómo se mitigan

| Riesgo | Probabilidad | Impacto | Mitigación implementada |
|---|---|---|---|
| **Dos operarios eligen el mismo equipo al mismo tiempo** | Media | Alto | Al iniciar, la consulta del equipo se hace dentro de una **transacción** con `SELECT … FOR UPDATE`: el segundo espera, ve el equipo ocupado y recibe 409 |
| **Un operario inicia o completa la actividad de otro** | Baja | Alto | `requireEstadoTurno` compara `id_operario` con el usuario del token: 403. Probado, y la mutación que quita esa comprobación la detecta una prueba |
| **El operario elige un equipo inadecuado** (otra categoría, en mantenimiento) | Media | Medio | `verificarEquipo` en el servidor (400 o 409); el modal solo deja elegir los disponibles y muestra el motivo de los demás |
| **No hay equipos disponibles de la categoría** | Baja | Medio | El modal lo avisa ("Avísale al líder de planta") y no deja iniciar; la coordinación puede liberar o reasignar |
| **Se pierde la planeación de equipos del día** (no se sabe de antemano qué máquina se usará) | Media | Medio | Aceptado por el Product Owner: el equipo se decide al iniciar. La pantalla "Maquinaria → en uso hoy" muestra los equipos ya tomados; si la planta necesita reservar equipos con anticipación, se puede volver a la primera versión de SC-01 (equipo sugerido) |
| **Un operario no sabe qué equipo elegir** | Media | Bajo | Solo ve los de la categoría correcta, con código y ubicación, y los no disponibles aparecen deshabilitados con su motivo |
| **Ampliar los permisos del operario abre otras acciones** | Baja | Alto | Solo se habilitan dos transiciones de estado. El cuerpo de la petición no cambia nada más; el resto de rutas siguen exigiendo `requirePlantScheduler` |
| **Archivos de carga masiva hechos con la plantilla anterior** (traen columna "Maquina") | Media | Bajo | No se rechazan: la columna se **ignora** y la vista previa avisa "La columna Maquina ya no se usa… Descarga la plantilla nueva" |
| **Las reglas de `update` y `validarTurnoInterno` se desincronizan** (ya registrado como deuda técnica) | Media | Medio | Las dos usan la misma función `verificarEquipo` para el equipo |

## 5. Impacto por componente

| Componente | Cambio |
|---|---|
| `backend/src/controllers/programacion.controller.js` | `reglaEquipo` y `verificarEquipo` compartidas. `validarTurnoInterno` y `update`: rechazan `id_maquina` (400) y el `INSERT`/`UPDATE` deja el equipo vacío. `updateEstado`: elección del equipo al iniciar, en transacción. Nuevo `getEquipos`. `getAll` devuelve `categoria_equipo`. La vista previa de importación avisa si el archivo trae columna "Maquina" |
| `backend/src/middlewares/requirePlantScheduler.js` | Nuevo `requireEstadoTurno` (permisos del operario sobre sus actividades) |
| `backend/src/routes/programacion.routes.js` | `PATCH /:id/estado` usa `requireEstadoTurno`; nueva ruta `GET /:id/equipos` |
| `backend/src/docs/openapi.js` | Ruta nueva y campo `id_maquina` al cambiar el estado (77 rutas documentadas) |
| `frontend/src/components/programacion/IniciarActividadModal.jsx` | **Nuevo**: "¿Qué herramienta vas a usar?" |
| `frontend/src/pages/Programacion.jsx` | Iniciar y Completar visibles para el operario en sus actividades (`puedeOperar`); el modal se abre al iniciar (también al arrastrar en el Kanban); "La elige el operario" cuando no hay equipo |
| `frontend/src/components/programacion/TurnoModal.jsx` | Sin campo de equipo; aviso "La máquina o herramienta la elige el operario al iniciar la actividad" |
| Carga masiva (`utils/importProgramacion.js`, `getPlantilla`, `ImportarModal.jsx`) | Plantilla sin columna "Maquina" ni hoja de máquinas, con una hoja **Instrucciones**. Obligatorias: Fecha y Operario. Una columna "Maquina" vieja se ignora con aviso |
| `backend/scripts/migrate_equipo_al_iniciar.js` + `seed.js` | Quitan el equipo de las actividades que siguen programadas |
| Pruebas | Backend 383 → 399 (16 nuevas). Frontend 55 → 62 (7 del modal). La E2E "fase sin equipo" se reemplaza por el flujo completo programar → iniciar → elegir equipo |
| Base de datos / infraestructura | Sin cambios de esquema ni de infraestructura; una migración de **datos** idempotente |

## 6. Cambios en los requisitos

| Requisito | Antes | Después |
|---|---|---|
| **RF-20** Programar actividades | "asignando personal, máquina y fechas" | Personal, fase y fecha. **La máquina la elige el operario al iniciar** |
| **RF-14 / RF-15** Registrar actividades y tiempos | Los registraba la coordinación | El **operario** inicia y completa sus actividades; el servidor sigue fijando las horas |
| **RF-04 / RNF-04** Restringir por rol | El operario no podía cambiar el estado | El operario puede **iniciar y completar solo las suyas**; validado en el servidor |
| **RNF-12** Registrar inicio o fin en máximo 3 pasos | 1 clic (coordinador) | 2 pasos para el operario: Iniciar → elegir equipo y confirmar. Completar: 2 pasos (Completar → confirmar). Sigue dentro de 3 |

## 7. Cómo revertir

El cambio no toca el esquema. Revertir los merges deja el comportamiento anterior (la migración de datos no se puede deshacer, pero solo vació el equipo de actividades sin iniciar; los respaldos diarios lo conservan). Las actividades que se iniciaron con un equipo elegido conservan ese `id_maquina`, que es un dato válido en los dos modelos.
