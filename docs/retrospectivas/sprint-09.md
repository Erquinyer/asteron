# Retrospectiva — Sprint 9 · Flujos E2E y cierre de T6

> **Estado:** llenada por Gabriel. **Nixon y David:** completen sus líneas en las secciones 2, 3 y 4.4 a 4.6, corrijan lo que no coincida con lo que vivieron y firmen. Los datos de PRs, commits y cobertura salen del repositorio y de [`docs/pruebas/reporte-ejecucion.md`](../pruebas/reporte-ejecucion.md).

**Fechas del sprint:** 14 / 11 / 2026 al 21 / 11 / 2026 (semana 7 del bootcamp de pruebas y entregables T6)
**Fecha de la retrospectiva:** ___ / ___ / 2026 · **Duración:** ___ min
**Facilitador (Scrum Master):** Nixon Alejo
**Asistentes:** ☐ Gabriel Leal (Product Owner) ☐ Nixon Alejo (Scrum Master) ☐ David Alejo (Desarrollador)

---

## 1. Objetivo del sprint y resultado

**Objetivo (Sprint Goal):** probar de punta a punta los flujos críticos de la planta, cerrar los requisitos que faltaban (fotos, errores, accesibilidad) y entregar el plan, la matriz, el reporte y la colección Postman de T6.

**¿Se cumplió?** ☐ Sí ☒ Parcialmente ☐ No. Los requisitos funcionales llegaron a 30/30 y los entregables de pruebas quedaron listos, pero las E2E de turnos y pedidos siguen en PRs sin integrar, y el despliegue espera un servidor.

| Historia / tarea | Responsable | Estado al cierre | Evidencia (PR, commit, captura) |
|---|---|---|---|
| E2E del flujo crítico "programar un turno", con pruebas de tiempos | Gabriel | ☐ Terminada ☒ Parcial ☐ No iniciada | PR #24 (pasa en su rama, espera revisión) |
| E2E del flujo crítico "registrar un pedido" | David | ☐ Terminada ☒ Parcial ☐ No iniciada | PR #20 (espera revisión) |
| Evidencia fotográfica (RF-25, RF-26), errores centralizados (RNF-06), accesibilidad (RNF-14) | Gabriel | ☒ Terminada ☐ Parcial ☐ No iniciada | PR #28 |
| Configuración de producción y corrección de RF-05 | Gabriel | ☒ Terminada ☐ Parcial ☐ No iniciada | PR #29 |
| Programación abre en "Pendientes" | Gabriel | ☒ Terminada ☐ Parcial ☐ No iniciada | PR #30 |
| Entregables T6: plan, matriz, reporte, Postman y cobertura de Programación | Gabriel | ☐ Terminada ☒ Parcial ☐ No iniciada | PR #42 (CI verde, espera aprobación) |
| AdminPanel con Testing Library, dobles para el dashboard, mantenimientos contra MySQL real | Nixon | ☐ Terminada ☒ Parcial ☐ No iniciada | PR #22, #23 y #31 (esperan revisión) |

**Puntos o horas planeados vs. logrados:** no estimamos en puntos; se planeó por requisito pendiente de la lista de chequeo (de 45/52 a 49/52).

## 2. ¿Qué salió bien? (mantener)

- **Gabriel:**
  - Probar con la **red lenta a propósito** encontró un defecto que nunca habríamos visto a mano: si se cambiaba la fecha mientras cargaba la disponibilidad, un operario ocupado aparecía libre.
  - Correr las E2E **en paralelo** destapó el #25 (códigos de empleado repetidos). Ese error solo pasa cuando dos personas crean usuarios al mismo tiempo.
  - Dejamos todos los defectos en GitHub con severidad y con el commit que los corrigió. Ahora cualquiera puede seguir la historia de cada uno.
- **Nixon:**
- **David:**
  - Dejé lista la base de la suite E2E para todo el grupo: backend propio contra la BD de pruebas, sesión que se prepara una sola vez y datos creados por API. Gabriel montó su flujo de turnos encima sin cambiar la configuración (PR #24).
  - La prueba de red lenta encontró que una recarga vieja de la lista pisaba la nueva: el pedido quedaba guardado en la BD pero desaparecía de la pantalla. La corrección en `useFetch` aplica a todas las listas de la app.
  - La suite completa pasa 5 de 5 veces seguidas y en paralelo (`--repeat-each=5`), sin ningún `waitForTimeout`.

## 3. ¿Qué salió mal o se puede mejorar? (cambiar)

| Problema | Causa | Efecto en el sprint |
|---|---|---|
| (Gabriel) Varios PRs de pruebas llevan días esperando revisión (#20 a #24, #31) | Una sola persona disponible para aprobar y todos cerrando T6 al mismo tiempo | Las E2E de turnos y pedidos no están en `develop`. Integré #30 y #32 con permisos de administrador, saltándome la revisión |
| (Gabriel) Al preparar la BD de pruebas se borró la BD de desarrollo | El esquema `asteron_v2.sql` empieza con `DROP DATABASE IF EXISTS asteron;`. El script que lo renombraba no cambió esa línea | Se recuperó el mismo día con el respaldo de las 15:16 y el registro binario de MySQL. Ahora `preparar-ambiente.sh` se detiene si alguna línea todavía nombra `asteron` |
| (Gabriel) No se ejecutó la integración con MySQL real en la corrida de T6 | Depende de Docker en un equipo local, y estaba apagado | El reporte la marca como "no ejecutada"; la última evidencia es de la semana 6 |
| (Nixon) | | |
| (David) Mi PR #20 esperó revisión dos semanas mientras `develop` cambiaba mucho | Todos cerrando T6 al mismo tiempo y una sola persona aprobando | Al actualizar la rama, todas mis E2E fallaban por el modal de la Ley 1581 y nadie lo había notado, porque el CI no corría E2E |
| (David) Empecé la semana 7 en ramas `test/...` aparte, igual que la 6 | No había aplicado el acuerdo del equipo de trabajar en la rama personal | Gabriel lo hizo notar a tiempo y pasé todo a `david/develop` antes de subirlo; desde entonces trabajo solo en esa rama |

## 4. Reflexión sobre el proceso de pruebas ⭐

**4.1 ¿Qué probamos este sprint y en qué capa?**

| Integrante | Capa | Qué probó | PR |
|---|---|---|---|
| Gabriel | E2E · API | Programar un turno (caso feliz, operario ocupado, fase sin equipo, doble clic, red lenta); 30 pruebas del controlador de Programación; colección Postman con 29 peticiones | #24, #42 |
| Nixon | Front · API · BD | AdminPanel con Testing Library; dobles de reloj y BD para el dashboard; mantenimientos contra MySQL real | #22, #23, #31 |
| David | E2E | Base de la suite E2E (BD de pruebas, sesión reutilizada, datos por API) y flujo de registrar un pedido: caso feliz, cliente faltante, fecha pasada, doble clic y red lenta | #20 |

**4.2 Cobertura al inicio y al cierre del sprint**

| App | Inicio | Cierre | ¿Subió el umbral del CI? |
|---|---|---|---|
| Backend | 66,49 % | 78,68 % (Programación: 38,8 % → 70,3 %) | ☒ Sí ☐ No (66 → 78 %) |
| Frontend | 3,13 % | 7,34 % | ☒ Sí ☐ No (3 → 7 %) |

**4.3 Defectos que encontraron las pruebas**

| Defecto | ¿Qué prueba lo encontró? | Severidad | ¿Se corrigió y se volvió a ejecutar? |
|---|---|---|---|
| Un operario ocupado aparecía libre si la disponibilidad de otra fecha llegaba tarde (`TurnoModal.jsx`) | E2E de tiempos con red lenta (Gabriel, PR #24) | ☐ Alta ☒ Media ☐ Baja | ☒ Sí ☐ No. Bandera `vigente` en el cleanup; la prueba falla sin la corrección |
| DEF-11 (#25): `EMP-NNN` repetido en altas simultáneas y atascado después de `EMP-999` | E2E en paralelo (Gabriel) | ☒ Alta ☐ Media ☐ Baja | ☐ Sí ☒ No. Pasa a T7 |
| DEF-10 (#26): un código de máquina largo o repetido respondía 500 | E2E de la semana 7 (Gabriel) | ☐ Alta ☒ Media ☐ Baja | ☒ Sí ☐ No. CP-API-27: 400 y 409 |
| DEF-03 (#35): recuperar la contraseña respondía 500 en toda BD | Revisión de RF-05 contra la BD de pruebas (Gabriel) | ☒ Alta ☐ Media ☐ Baja | ☒ Sí ☐ No. `c5a19c7`, CP-API-08 |
| DEF-09 (#39): "Actividades en curso" desde un proyecto mostraba un día vacío | Uso del sistema (Gabriel) | ☐ Alta ☒ Media ☐ Baja | ☒ Sí ☐ No. `618e182`, CP-API-24 |
| Un pedido recién creado desaparecía de la lista si una recarga vieja llegaba tarde (`useFetch.js`) | E2E de tiempos con red lenta (David, PR #20) | ☐ Alta ☒ Media ☐ Baja | ☒ Sí ☐ No. `cb7c5b1`; 3/3 en rojo antes, 5/5 en verde después, más 2 pruebas unitarias |
| Con una BD nueva creada desde `asteron_v2.sql` el login respondía 500 (faltaba `acciones_modulo`) | Base de la suite E2E (David) | ☒ Alta ☐ Media ☐ Baja | ☒ Sí ☐ No. La tabla entró al esquema con el PR #28; el seed E2E también la crea |
| Los campos de los ítems y los botones de ícono de Pedidos no tenían nombre accesible | E2E de pedidos (David) | ☐ Alta ☐ Media ☒ Baja | ☒ Sí ☐ No. `f05874b` |
| DEF-05 y DEF-06 (#40, #41): la E2E de crear cliente se rompió con el botón "Mostrar contraseña" y con el modal de la Ley 1581 | Corrida E2E de T6 (Gabriel) | ☐ Alta ☐ Media ☒ Baja | ☒ Sí ☐ No. `3789b7c`, 2/2 con BD nueva y con política aceptada |

**4.4 ¿Qué aprendimos sobre cómo probar?**

- **Gabriel:**
  - **La cobertura no dice si la prueba sirve; la mutación sí.** Cambié `Math.min(99, …)` por `Math.min(100, …)` en el avance y falló solo la prueba que debía (CP-UNIT-01).
  - Nuestras propias mejoras rompieron las E2E: la accesibilidad agregó un botón llamado "Mostrar contraseña" y la Ley 1581 un modal que tapa la pantalla. Una E2E se debe correr **después** de cada funcionalidad que toca la interfaz, no solo al final.
  - Los errores de concurrencia y de tiempos no aparecen probando "a mano y despacio". Hay que forzarlos con trabajadores en paralelo y respuestas retrasadas.
  - Un ambiente de pruebas "separado" solo es seguro si el script que lo crea se revisa línea por línea. Ahora el script verifica que no toque la base de desarrollo antes de ejecutar nada.
- **Nixon:**
- **David:**
  - Un defecto de tiempos se vuelve reproducible si se retrasa la respuesta a propósito con `page.route`. La espera queda en la red simulada y no en el test.
  - Las aserciones *web-first* (`toBeVisible`, `toHaveCount`) esperan solas. Con ellas no hacen falta pausas fijas, y la prueba falla solo cuando la app falla.
  - Si `getByRole` o `getByLabel` no encuentran un campo, un lector de pantalla tampoco lo encuentra: los campos de los ítems de Pedidos no tenían nombre accesible, y se corrigió en el componente en vez de usar `getByTestId`.

**4.5 ¿Qué fue difícil de probar y por qué?**

- **Gabriel:**
  - Las pruebas de tiempos. React en modo desarrollo ejecuta los efectos dos veces, y una respuesta retrasada que "sobrevivía" al test tumbaba otro que ya había pasado (`Fetch response has been disposed`). Se resolvió con `page.unrouteAll` en el `afterEach`.
  - La recuperación de contraseña con un correo real (CP-MAN-01). Necesita un buzón y credenciales SMTP que no tenemos en el ambiente de pruebas.
- **Nixon:**
- **David:**
  - Hacer determinista la prueba de la recarga tardía: React en desarrollo lanza dos cargas iniciales, y hubo que retrasar justo la recarga que sigue al primer pedido para que el defecto apareciera 3 de 3 veces.
  - Preparar los datos: con una BD nueva creada desde `asteron_v2.sql` nadie podía iniciar sesión (faltaba la tabla `acciones_modulo`) y el seed general fallaba a mitad de camino. Hice un seed mínimo solo para E2E.

**4.6 ¿Las pruebas nos ahorraron trabajo o nos lo dieron?**

- **Gabriel:**
  - **Nos ahorraron:** el defecto de disponibilidad en `TurnoModal` habría hecho que el líder de planta llenara todo el formulario para recibir un error al final. Lo encontró una prueba, no un usuario de Macromet.
  - **Nos dieron:** al integrar mis cambios con los del equipo hubo que ajustar pruebas que dependían del orden de las consultas simuladas (`61ef8b2`), y las dos E2E que rompimos nosotros mismos.
- **Nixon:**
- **David:**
  - **Nos ahorraron:** con el defecto de la lista, una persona habría vuelto a crear el pedido creyendo que no se guardó, y habría quedado duplicado. Lo encontró una prueba.
  - **Nos dieron:** mantener las E2E cuando cambia la interfaz. El modal de la Ley 1581 tapaba la pantalla y rompió todas las E2E, y como el CI todavía no corría E2E nadie se enteró hasta que actualicé mi rama.

## 5. Acciones para el próximo sprint (T7)

| Acción | Responsable | Cómo sabremos que se cumplió |
|---|---|---|
| Corregir el #25 con una prueba de altas simultáneas | Gabriel | #25 cerrado; la prueba falla sin la corrección |
| Correr la integración con MySQL real dentro del CI | David | Job de integración en `tests.yml`, en verde |
| Pruebas de las páginas Proyectos y Programación en el frontend | Nixon | Cobertura del frontend ≥ 15 % |
| Acordar un segundo revisor y revisar cada PR en menos de 2 días | Nixon (Scrum Master) | Ningún PR abierto más de 2 días sin revisión |
| Los commits `fix` citan su issue, por ejemplo `fix(usuarios): ... (#25)` | Todos | `git log` del sprint |
| Desplegar en un VPS con HTTPS y monitorear `/api/health` | Gabriel | URL pública con HTTPS y una semana de monitoreo |

**Revisión de las acciones del sprint anterior:**

| Acción anterior | ¿Se cumplió? | Comentario |
|---|---|---|
| Subir Programación por encima del 50 % | ☒ Sí ☐ Parcial ☐ No | 70,3 % con 30 pruebas nuevas (`0fbc23a`) |
| Registrar defectos como issues con severidad | ☒ Sí ☐ Parcial ☐ No | Issues #33 a #41 con etiquetas `severidad: *`; los anteriores se registraron después, con su commit |
| Subir la cobertura real del frontend por encima del 3 % | ☐ Sí ☒ Parcial ☐ No | 7,34 %; sigue muy baja (ver `docs/deuda-tecnica.md`) |
| Abrir PR por rama de pruebas y revisar en menos de 2 días | ☐ Sí ☒ Parcial ☐ No | Se abrieron los PRs, pero varios esperan revisión desde el 17–18 nov |

## 6. Firmas

| Integrante | Rol | Firma |
|---|---|---|
| Gabriel Alejandro Leal | Product Owner | |
| Nixon Hernán Alejo | Scrum Master | |
| David Esteban Alejo | Desarrollador | David Esteban Alejo |
