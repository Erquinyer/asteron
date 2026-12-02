# Solicitud de cambio SC-01 · El operario elige el equipo al iniciar la actividad

| | |
|---|---|
| **Fecha** | 1 dic 2026 |
| **Solicita** | Gabriel Leal (Product Owner), por necesidad de la planta de Macromet |
| **Módulo** | Programación de planta |
| **Requisitos afectados** | RF-20, RF-14, RF-15, RF-04, RNF-04, RNF-12 |
| **Estado** | Implementado en la rama `gabriel/equipo-al-iniciar` |

## 1. Qué se pide

**Antes:** el coordinador de planta creaba la actividad y asignaba la máquina o herramienta. En las fases que la exigen (Corte, Doblez, Soldadura, Lijado y Ensamble) era obligatoria. El operario no podía iniciar ni completar nada: solo veía su actividad.

**Ahora:** el **operario**, al **iniciar** su actividad, responde **"¿Qué herramienta vas a usar?"** y elige el equipo. El coordinador puede dejar el equipo vacío o **sugerir** uno, que el operario confirma o cambia.

```mermaid
flowchart LR
    subgraph Antes
        A1["Coordinador programa<br/>operario + EQUIPO + fase + fecha"] --> A2["Coordinador inicia"] --> A3["Coordinador completa"]
    end
    subgraph Ahora
        B1["Coordinador programa<br/>operario + fase + fecha<br/>(equipo opcional = sugerido)"] --> B2["Operario pulsa Iniciar"]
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
| **Datos existentes** | Las actividades ya programadas con equipo siguen funcionando: ese equipo pasa a ser el **sugerido**. |
| **App móvil** | Funciona igual: el operario puede iniciar desde el celular, que es donde más sentido tiene. |

## 3. Decisiones tomadas

| # | Decisión | Por qué |
|---|---|---|
| D1 | Al programar, el equipo es **opcional**. Si se elige, queda como **sugerido** | La coordinación conserva la opción de planear; el operario conoce el estado real de la herramienta al momento de trabajar |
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
| **Se pierde la planeación de equipos del día** (no se sabe de antemano qué máquina se usará) | Media | Bajo | El coordinador puede seguir sugiriendo equipo, y ese equipo queda **reservado** ese día para esa actividad. La pantalla "Maquinaria → en uso hoy" cuenta los equipos ya elegidos o sugeridos |
| **Un operario no sabe qué equipo elegir** | Media | Bajo | Solo ve los de la categoría correcta, con código y ubicación; el sugerido viene marcado |
| **Ampliar los permisos del operario abre otras acciones** | Baja | Alto | Solo se habilitan dos transiciones de estado. El cuerpo de la petición no cambia nada más; el resto de rutas siguen exigiendo `requirePlantScheduler` |
| **Regresión en la importación desde Excel** | Baja | Medio | La importación usa las mismas reglas (`validarTurnoInterno`): ahora acepta filas sin equipo, que es coherente con el flujo nuevo |
| **Las reglas de `update` y `validarTurnoInterno` se desincronizan** (ya registrado como deuda técnica) | Media | Medio | Las dos usan la misma función `verificarEquipo` para el equipo |

## 5. Impacto por componente

| Componente | Cambio |
|---|---|
| `backend/src/controllers/programacion.controller.js` | `reglaEquipo` y `verificarEquipo` compartidas. `validarTurnoInterno` y `update`: el equipo es opcional y se valida su categoría y estado. `updateEstado`: elección del equipo al iniciar, en transacción. Nuevo `getEquipos`. `getAll` devuelve `categoria_equipo` |
| `backend/src/middlewares/requirePlantScheduler.js` | Nuevo `requireEstadoTurno` (permisos del operario sobre sus actividades) |
| `backend/src/routes/programacion.routes.js` | `PATCH /:id/estado` usa `requireEstadoTurno`; nueva ruta `GET /:id/equipos` |
| `backend/src/docs/openapi.js` | Ruta nueva y campo `id_maquina` al cambiar el estado (77 rutas documentadas) |
| `frontend/src/components/programacion/IniciarActividadModal.jsx` | **Nuevo**: "¿Qué herramienta vas a usar?" |
| `frontend/src/pages/Programacion.jsx` | Iniciar y Completar visibles para el operario en sus actividades (`puedeOperar`); el modal se abre al iniciar (también al arrastrar en el Kanban); "La elige el operario" cuando no hay equipo |
| `frontend/src/components/programacion/TurnoModal.jsx` | Equipo opcional: "Que la elija el operario al iniciar" |
| Pruebas | Backend 383 → 399 (16 nuevas). Frontend 55 → 62 (7 del modal). La E2E "fase sin equipo" se reemplaza por el flujo completo programar → iniciar → elegir equipo |
| Base de datos / infraestructura | Sin cambios |

## 6. Cambios en los requisitos

| Requisito | Antes | Después |
|---|---|---|
| **RF-20** Programar actividades | "asignando personal, máquina y fechas" | Personal, fase y fecha; la máquina es opcional (sugerida) y **la confirma o elige el operario al iniciar** |
| **RF-14 / RF-15** Registrar actividades y tiempos | Los registraba la coordinación | El **operario** inicia y completa sus actividades; el servidor sigue fijando las horas |
| **RF-04 / RNF-04** Restringir por rol | El operario no podía cambiar el estado | El operario puede **iniciar y completar solo las suyas**; validado en el servidor |
| **RNF-12** Registrar inicio o fin en máximo 3 pasos | 1 clic (coordinador) | 2 pasos para el operario: Iniciar → elegir equipo y confirmar. Completar: 2 pasos (Completar → confirmar). Sigue dentro de 3 |

## 7. Cómo revertir

El cambio no toca el esquema. Revertir el merge de la rama deja el comportamiento anterior. Las actividades que se iniciaron con un equipo elegido conservan ese `id_maquina`, que es un dato válido en los dos modelos.
