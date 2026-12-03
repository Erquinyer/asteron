# Solicitud de cambio SC-05 · La app guarda las acciones sin conexión y las envía después

| | |
|---|---|
| **Fecha** | 2 dic 2026 |
| **Solicita** | Gabriel Leal (Product Owner), decisión 2 del [análisis de la app móvil](../proyecto/app-movil-analisis.md) (sección 7.1) |
| **Módulo** | Programación de planta (app móvil del operario) y evidencia fotográfica |
| **Depende de** | [SC-01](equipo-al-iniciar.md), [SC-02](varias-herramientas.md), [SC-03](operario-solo-sus-actividades.md), [SC-04](avance-operario.md) y la fase 1 de la app móvil |
| **Requisitos afectados** | RF-14, RF-15 (hora de inicio y fin), RF-18 (correcciones con trazabilidad), RF-25 (evidencia), RNF-05, RNF-12, RNF-17 |
| **Estado** | **Implementado** (3 dic 2026): servidor (PR #71/#72), cola en la app (PR #73/#74) y marca en la web (entrega 3). Validado en un iPhone real en modo avión |
| **Jira** | [SCRUM-46](https://asteron-macromet.atlassian.net/browse/SCRUM-46) |

## 1. Qué se pide

En algunas zonas de la planta se pierde la señal. Hoy, sin conexión, la app bloquea iniciar, completar, el avance y las fotos, y el operario tiene que caminar hasta donde haya señal o dejarlo para después y olvidarlo. Se pide que **la app guarde la acción en el celular y la envíe sola cuando vuelva la señal**, con la hora real en que el operario tocó el botón.

## 2. Por qué es un cambio de regla y no solo de pantalla

Hoy **la hora la pone el servidor**: `updateEstado` usa un `new Date()` de Node al iniciar y al completar, y el tiempo real sale de esas dos horas. Así nadie puede escribir una hora a mano. La única forma de cambiarla es `PATCH /:id/tiempos`, con permiso de edición, un motivo y un registro en `correcciones_tiempo` (RF-18).

Si la acción se envía después, la hora de llegada al servidor ya no es la real. Por eso el servidor tiene que **aceptar una hora que viene del celular**, que es justo lo que la regla actual evitaba. Para que siga siendo confiable, esa hora se **valida**, se **marca** y queda **auditada**. Son las reglas aprobadas el 2 dic 2026 en la sección 7.2 del análisis, desarrolladas aquí.

## 3. Qué se podrá hacer sin conexión

| Acción | Sin conexión | Por qué |
|---|---|---|
| Iniciar **su** actividad (eligiendo herramientas) | ✅ Se guarda | Es lo que más se necesita en la planta |
| Ajustar el avance de **su** actividad en curso | ✅ Se guarda (solo el último valor) | El avance no depende de la hora |
| Completar **su** actividad | ✅ Se guarda | Junto con iniciar, da el tiempo real |
| Tomar fotos de evidencia | ✅ Se guardan en el celular | Hasta el límite de la sección 8 |
| Ver sus actividades | ✅ La última lista descargada, con el aviso "Sin conexión · datos de las 07:40" | Lectura de lo que ya tenía |
| Cancelar, devolver a programada, programar, reasignar | ❌ Exige conexión | Son de la coordinación y cambian el plan de otros |
| Cambiar contraseña, aceptar la política de datos | ❌ Exige conexión | Deben quedar registrados al instante |

## 4. Cómo funciona

```mermaid
sequenceDiagram
    autonumber
    actor O as Operario
    participant A as App (celular)
    participant C as Cola en el celular (IndexedDB)
    participant S as Servidor
    O->>A: Iniciar (sin señal, 07:02)
    A->>C: guarda {id_accion, iniciar, id_programacion, herramientas, hora_dispositivo 07:02}
    A-->>O: tarjeta "En curso" + "Pendiente de enviar"
    O->>A: Foto (07:40) y Completar (09:15)
    A->>C: guarda foto y completar, en orden
    Note over A,S: vuelve la señal (09:30)
    A->>S: PATCH /programacion/:id/estado {estado, id_maquinas, id_accion, hora_dispositivo: 07:02}
    S->>S: valida la hora, aplica, registra en sincronizaciones_actividad
    S-->>A: 200 (hora aplicada 07:02)
    A->>S: POST /evidencias (foto, id_accion, hora_dispositivo 07:40)
    A->>S: PATCH /programacion/:id/estado {completado, id_accion, hora_dispositivo: 09:15}
    S-->>A: 200 · tiempo real = 2 h 13 min
    A-->>O: "3 acciones enviadas"
```

### 4.1 En el servidor

**1. Mismos endpoints, dos campos opcionales.** No se crea un endpoint nuevo: así se conservan los permisos que ya existen (`requireEstadoTurno`, `requireAvanceTurno`, permiso de evidencias) y todas las reglas (SC-01 a SC-04).

| Campo | Dónde | Para qué |
|---|---|---|
| `hora_dispositivo` | `PATCH /programacion/:id/estado` (iniciar, completar) y `POST /evidencias` | La hora en que el operario tocó el botón |
| `id_accion` | Los mismos y `PATCH /programacion/:id/avance` | Identificador único (UUID) que la app le pone a cada acción guardada |

Sin esos campos, todo funciona exactamente como hoy (la web y la app con señal no cambian).

**2. Validación de `hora_dispositivo`.** Si no cumple, se usa la hora de llegada al servidor y se anota el motivo. La acción no se rechaza.

| Regla | Ejemplo que falla | Motivo anotado |
|---|---|---|
| No está en el futuro (tolerancia de **2 minutos** por relojes desfasados) | El celular tiene la hora adelantada | "Hora del celular en el futuro" |
| No tiene más de **12 horas** | Se envió al día siguiente | "Más de 12 horas sin enviar" |
| No es anterior al día programado de la actividad | Inicio del 1 dic en una actividad del 2 dic | "Anterior al día programado" |
| Completar: después del inicio (con 1 s de tolerancia, porque MySQL guarda la hora redondeada al segundo) | Fin 07:00 con inicio 07:02 | "Fin anterior al inicio" |
| No se cruza con otra actividad del mismo operario (la misma regla de `corregirTiempos`) | Inicio 07:02 cuando otra terminó a las 07:30 | "Se cruza con otra actividad" |

**3. Auditoría: nueva tabla `sincronizaciones_actividad`.** Sigue el mismo patrón que `correcciones_tiempo`: una fila por cada acción que llegó con `id_accion`.

| Campo | Tipo | Descripción |
|---|---|---|
| `id_sincronizacion` | INT PK | |
| `id_accion` | CHAR(36) **UNIQUE** | El UUID de la app: evita aplicar dos veces la misma acción |
| `id_programacion` | INT FK → programacion_planta (CASCADE) | |
| `accion` | ENUM('iniciar','completar','avance','foto') | |
| `hora_dispositivo` | DATETIME | La que mandó el celular |
| `hora_servidor` | DATETIME | Cuándo llegó |
| `hora_aplicada` | DATETIME | La que quedó guardada |
| `ajustada` | BOOLEAN | `true` si no pasó la validación |
| `motivo` | VARCHAR(120) NULL | Por qué se ajustó |
| `id_usuario` | INT FK → usuarios (SET NULL) | Quién la registró |
| `id_evidencia` | INT FK → evidencias_fotograficas (SET NULL) | La foto creada. Se agregó al implementar: con ella, si la app reenvía una foto, el servidor responde la que ya guardó |

**4. Una acción no se aplica dos veces.** Si la señal se cae justo después de que el servidor guardó la acción, la app no recibe la respuesta y la vuelve a enviar. Con `id_accion` UNIQUE, el servidor reconoce el reintento y responde 200 con lo que ya había aplicado, sin repetirlo. Sin esto podría, por ejemplo, subirse una foto dos veces.

**5. Lo demás no cambia.** El tiempo real sigue calculándose con las horas aplicadas. El avance de la fase se recalcula igual (`recomputeFase`). Las alertas de "tiempo excedido" y los reportes usan esas horas.

### 4.2 En la app

| Pieza | Qué hace |
|---|---|
| **Cola en IndexedDB** | Guarda las acciones en orden, con las fotos como archivos. Se usa IndexedDB porque `localStorage` solo admite unos 5 MB de texto y una foto puede pesar hasta 5 MB. Sin librería nueva: un envoltorio pequeño propio |
| **Pantalla al instante** | Al iniciar sin señal, la tarjeta pasa a "En curso" con el chip "Pendiente de enviar" (diseño 2b), y el cronómetro cuenta desde la hora del celular |
| **Envío automático** | Al volver la señal, al volver a la app, al bajar para actualizar y cada minuto mientras haya pendientes. Una acción a la vez, en orden: si una falla, las siguientes **de esa actividad** esperan |
| **Herramientas sin señal** | Con señal, la app descarga la lista de herramientas de cada actividad programada. Sin señal usa esa copia, con el aviso "Disponibilidad sin confirmar": el servidor la valida al enviar |
| **Avisos** | "Sin conexión · N acciones por enviar" con su hoja "Acciones por enviar" (diseño 2b) y "N acciones enviadas" al terminar (diseño 2c) |
| **Una cola por usuario** | Cada acción guarda el usuario. Si en el mismo celular entra otra persona, no se envían las acciones del anterior |
| **Cerrar sesión** | Si hay pendientes, la app avisa: "Tienes 3 acciones sin enviar. Si cierras sesión se enviarán cuando vuelvas a entrar" |

### 4.3 Conflictos al enviar

| Situación | Qué responde el servidor | Qué hace la app |
|---|---|---|
| La herramienta elegida ya la tomó otro operario | 409 con el nombre de la herramienta | Muestra el error **dentro de la tarjeta** (ajuste 4 del análisis): "La Tronzadora 01 ya estaba en uso. Elige otra herramienta". Al elegir otra, se reenvía **con la misma hora de inicio** |
| La coordinación canceló o reasignó la actividad mientras tanto | 409 o 403 | "Esta actividad cambió mientras no tenías señal" y la acción se descarta. Si había fotos, se intenta subirlas igual (son evidencia). Si el permiso ya no lo deja, la app avisa |
| Tenía otra actividad en curso (regla actual de `updateEstado`) | 409 | La app tampoco deja iniciar una segunda sin señal: aplica la misma regla en el celular |
| La sesión venció (8 h) | 401 | La cola **no se borra**. Se pide iniciar sesión y, si entra el mismo usuario, se sigue enviando. Hoy el 401 cierra la sesión: para el envío de la cola ese comportamiento se ajusta |
| La hora no pasó la validación | 200 (con `ajustada: true`) | Se envía igual; la coordinación ve la marca |

## 5. Qué ve la coordinación

- **Web, Programación:** las actividades con alguna acción registrada sin conexión muestran el ícono "Registrada sin conexión". En el detalle aparece la lista de esas acciones: hora del celular, hora aplicada y, si se ajustó, el motivo.
- **Corrección de tiempos:** no cambia. Si una hora ajustada no es la correcta, la coordinación la corrige como hoy (`PATCH /:id/tiempos`, con motivo y registro).

## 6. Viabilidad

| Aspecto | Resultado |
|---|---|
| **Esquema** | Una tabla nueva (`sincronizaciones_actividad`). Migración idempotente `migrate_sin_conexion.js` en `pnpm migrar` y el cambio en `Data Base/asteron_v2.sql`. No modifica tablas existentes |
| **API** | Dos campos opcionales en 3 endpoints, más un endpoint de lectura para el detalle (`GET /programacion/:id/sincronizaciones`). Se documenta en OpenAPI |
| **Compatibilidad** | Sin los campos nuevos, todo funciona como hoy: la web y la app con señal no cambian |
| **Dependencias** | Ninguna nueva. IndexedDB está en el navegador y en la vista web de iOS y Android |
| **Riesgo principal** | Que el celular tenga la hora mal configurada. Lo cubren la tolerancia de 2 minutos, el límite de 12 horas, la marca y la corrección de tiempos de siempre |
| **Infraestructura** | Sin cambios |

## 7. Plan de entregas

| Entrega | Contenido | Pruebas |
|---|---|---|
| **1. Servidor** (`gabriel/sin-conexion-servidor`) | Tabla y migración; `hora_dispositivo` e `id_accion` en estado, avance y evidencias; validación de la hora; acciones repetidas que no se aplican dos veces; lectura de sincronizaciones; OpenAPI | Unitarias y de API: cada regla de la sección 4.1, el reintento con el mismo `id_accion` y el conflicto de herramienta |
| **2. Cola en la app** (`gabriel/sin-conexion-app`) | IndexedDB, envío automático, pantalla al instante, copia de herramientas, avisos 2b/2c, conflicto en la tarjeta, cerrar sesión con pendientes | Componentes y una E2E con `context.setOffline(true)` de Playwright: iniciar y completar sin señal y luego sincronizar |
| **3. Coordinación y cierre** (`gabriel/sin-conexion-web`) | Ícono y detalle en la web; documentación, guía, Jira; prueba en el iPhone real (modo avión) | Componentes de la web y prueba manual en el iPhone |

## 8. Decisiones tomadas (2 dic 2026)

| # | Pregunta | Decisión |
|---|---|---|
| 1 | Tolerancia del reloj del celular hacia el futuro | **2 minutos** |
| 2 | Fotos guardadas sin señal | **Máximo 10** (unos 50 MB); con más, la app pide buscar señal antes de tomar otra |
| 3 | Hora que se cruza con otra actividad del mismo operario | **Se usa la hora de llegada y se marca** con el motivo, como las demás reglas |
| 4 | Dónde ve la coordinación la marca "Registrada sin conexión" | **Solo en Programación** (lista y detalle). El reporte de horas no cambia |

## 9. Pruebas previstas

- **Servidor:** cada regla de la tabla de validación (futuro, 12 h, día anterior, fin antes del inicio, cruce); `id_accion` repetido (200 sin aplicar dos veces); sin campos nuevos todo funciona igual (pruebas actuales); permisos (otro operario: 403); herramienta tomada: 409 que conserva la hora.
- **App:** la cola persiste al cerrar y abrir la app; el orden se respeta; avance (solo el último valor); conflicto de herramienta en la tarjeta; cola de otro usuario; cerrar sesión con pendientes.
- **E2E:** sin señal se inicia y completa, con señal se sincroniza, y la web muestra "Registrada sin conexión" con la hora del celular.
- **iPhone real:** modo avión en la planta simulada (iniciar, foto, completar) y al quitarlo, "3 acciones enviadas".

## 10. Implementación de la entrega 1 (servidor)

| Pieza | Archivo |
|---|---|
| Reglas de la hora, lectura de los campos y registro | `backend/src/utils/sincronizacion.js` |
| Iniciar y completar (en la misma transacción que el cambio de estado) | `programacion.controller.js` → `updateEstado` |
| Avance | `programacion.controller.js` → `updateAvance` |
| Fotos | `evidencias.controller.js` → `create` |
| Lectura para el detalle | `GET /programacion/:id/sincronizaciones` → `getSincronizaciones` |
| Tabla | `Data Base/asteron_v2.sql` y `backend/scripts/migrate_sin_conexion.js` (en `pnpm migrar`) |

Si dos envíos de la misma acción llegan a la vez, el segundo choca con el `UNIQUE` de `id_accion`: el servidor deshace lo suyo (y, si era una foto, borra la copia) y responde lo que guardó el primero.

**Pruebas:** backend 444 (+24): `tests/sincronizacion.test.js` (reglas), `tests/api/programacion.test.js` (iniciar, completar, avance, reenvío, lectura) y `tests/evidencias.test.js` (fotos). Con MySQL real (base de desarrollo, con respaldo previo): la migración dos veces y un reenvío que responde `repetida` (CP-INT-07).

## 11. Implementación de la entrega 2 (cola en la app)

| Pieza | Archivo | Qué hace |
|---|---|---|
| Almacén | `frontend/src/movil/cola/almacen.js` | IndexedDB (`asteron-movil`): la cola `acciones` y las `copias` (última lista de actividades y herramientas de cada una). Sin librería |
| Envío | `cola/enviar.js` | `procesarCola`: en orden, con `id_accion` y la hora del celular. Se detiene sin señal, con la sesión vencida (401) o si el servidor falla; un 4xx deja la acción en conflicto y lo siguiente de esa actividad espera (las fotos no). Las fotos se guardan como bytes y se rearman al enviar |
| Estado | `cola/useCola.js` | Una cola por sesión (en `LayoutMovil`). Envía al abrir, al volver la señal, al volver a la app, al bajar para actualizar y cada minuto si hay pendientes. Un avance nuevo reemplaza al pendiente de la misma actividad |
| Vista | `cola/vista.js` | `aplicarPendientes`: la lista con lo pendiente encima (iniciado → "En curso" con chip; completado → sale de la lista). Máximo 10 fotos pendientes |
| Pantalla | `HoyOperario.jsx` | Con señal va directo; sin señal, si la petición no llega o si la actividad ya tiene algo en cola (para respetar el orden), a la cola. Sin señal muestra la última copia ("Datos guardados a las 07:40") |
| Herramientas | `useSeleccionHerramientas(item, cargar)` | La app le pasa una carga con copia: sin señal usa la última y avisa "disponibilidad sin confirmar" |
| Avisos | `LayoutMovil.jsx`, `componentes/AccionesPorEnviar.jsx` | "Sin conexión · N acciones por enviar · Ver", "N acciones necesitan tu atención", "Tu sesión venció · Iniciar sesión" y la hoja "Acciones por enviar" (diseño 2b) |
| Conflicto | `TarjetaEnCurso.jsx` | Dentro de la tarjeta: "No se pudo iniciar" + "Elegir herramienta" (conserva la hora) o "Descartar" (ajuste 4) |
| Sesión | `api/axios.js` | Los envíos de la cola (`{ cola: true }`) no cierran la sesión con un 401: la app avisa y la cola se conserva. Cerrar sesión con pendientes pide confirmación |
| Regla del servidor en el celular | `HoyOperario.jsx` | Con una actividad en curso no se puede iniciar otra (el servidor responde 409; ahora la app tampoco lo permite) |

**Pruebas:** frontend 113 (+15): `cola/cola.test.js` (almacén con `fake-indexeddb`, orden, sin señal, sesión vencida, conflicto que bloquea solo esa actividad, fotos), `HoyOperario.test.jsx` (sin señal va a la cola, petición que no llega, chip "Pendiente de enviar", conflicto en la tarjeta, bloqueo de una segunda actividad). E2E `e2e/tests/app-movil-sin-conexion.spec.js` con `context.setOffline`: iniciar y completar sin señal y, al volver, "2 acciones enviadas" con las dos acciones registradas en el servidor.

**Hallazgo al revisarla en el navegador:** al iniciar sin señal la pantalla quedaba en blanco por un ciclo infinito de renders (el objeto de la cola era nuevo en cada render y se usaba como dependencia). Se memorizó (`useMemo`) antes de integrarla.

**Hallazgo del CI:** la E2E falló una vez de cada varias corridas. Si se iniciaba y completaba en el mismo segundo, MySQL guardaba el inicio redondeado (07:02:03,6 → 07:02:04) y el fin (07:02:03,9) quedaba "antes" del inicio, así que la hora se ajustaba sin motivo real. Se tolera 1 segundo y, en ese caso, el fin toma la hora de inicio (tiempo real 0, nunca negativo). Prueba nueva en `backend/tests/sincronizacion.test.js`.

## 12. Implementación de la entrega 3 (web y cierre)

| Pieza | Archivo | Qué hace |
|---|---|---|
| Datos de la marca | `programacion.controller.js` → `getAll` | Cada actividad trae `acciones_sin_conexion` y `horas_ajustadas` |
| Ícono | `components/programacion/RegistroSinConexion.jsx` → `MarcaSinConexion` | En la fila de la lista y en la tarjeta Kanban de Programación. Ícono de advertencia si alguna hora se ajustó (decisión 4: solo en Programación) |
| Detalle | `RegistroSinConexion` en el detalle de la actividad | Tabla con la acción, la hora del celular, la guardada y el estado ("Hora del celular", el motivo si se ajustó, o "El avance no usa hora"). Solo consulta el servidor si la actividad tiene acciones sin conexión |

**Pruebas:** frontend 117 (+4, `RegistroSinConexion.test.jsx`). Revisada en la web real: la actividad con un registro sin conexión muestra el ícono y su tabla.

**Prueba en un iPhone real (3 dic 2026, CP-MAN-02):** el usuario, con la app instalada por cable y el Mac en el hotspot del iPhone, activó el modo avión, guardó el avance, tomó una foto, completó una actividad e inició otra eligiendo herramienta de la copia ("disponibilidad sin confirmar"); al quitar el modo avión la app envió las acciones y la web mostró la marca "Registrada sin conexión" con la hora del celular. Todo funcionó como se esperaba.

Con esta entrega se cierra la fase 1b de la app móvil ([SCRUM-46](https://asteron-macromet.atlassian.net/browse/SCRUM-46)).
