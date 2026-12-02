# Retrospectiva — Sprint 8 · Pruebas por capas y permisos en el servidor

> **Estado:** llenada por Gabriel. **Nixon y David:** completen sus líneas en las secciones 2, 3 y 4.4 a 4.6, corrijan lo que no coincida con lo que vivieron y firmen. Los datos de PRs, commits y cobertura salen del repositorio (`git log`, `docs/matriz-rotacion.md`, `docs/retos/`).

**Fechas del sprint:** 03 / 11 / 2026 al 13 / 11 / 2026 (semanas 4 a 6 del bootcamp de pruebas)
**Fecha de la retrospectiva:** ___ / ___ / 2026 · **Duración:** ___ min
**Facilitador (Scrum Master):** Nixon Alejo
**Asistentes:** ☐ Gabriel Leal (Product Owner) ☐ Nixon Alejo (Scrum Master) ☐ David Alejo (Desarrollador)

---

## 1. Objetivo del sprint y resultado

**Objetivo (Sprint Goal):** montar el proceso de pruebas por capas (Front, API, BD, E2E) con CI y umbral de cobertura, y cerrar los requisitos de permisos en el servidor, registro de tiempos y reportes.

**¿Se cumplió?** ☐ Sí ☒ Parcialmente ☐ No. Las cuatro capas quedaron con pruebas y el CI exige cobertura, pero la cobertura real del frontend resultó ser del 3 %.

| Historia / tarea | Responsable | Estado al cierre | Evidencia (PR, commit, captura) |
|---|---|---|---|
| Permisos en el servidor, registro de tiempos y módulo de reportes (RF-04, 15, 16, 18, 29, 30) | Gabriel | ☒ Terminada ☐ Parcial ☐ No iniciada | `959ba49` |
| Alertas por rol, mantenimientos programados y filtros de pedidos (RF-08, 24, 27, 28) | Gabriel | ☒ Terminada ☐ Parcial ☐ No iniciada | `5c0b9e2` |
| Pruebas de Gabriel en las 4 capas: E2E, Front, API y BD | Gabriel | ☒ Terminada ☐ Parcial ☐ No iniciada | PR #12, #13, #14 y #15 (integrados el 10 nov) |
| Pruebas de API, Front y E2E con dobles de BD, reloj y correo | David | ☒ Terminada ☐ Parcial ☐ No iniciada | PR #4, #5, #6 y #7 (integrados el 10 nov) |
| Swagger, bitácora, Ley 1581, respaldos y prueba de carga (RNF-07, 08, 09, 16, 19, 22) | David | ☒ Terminada ☐ Parcial ☐ No iniciada | Commits del 13 nov en `david/develop` |
| Pruebas de contrato del API y dobles MSW en la capa Front | Nixon | ☐ Terminada ☒ Parcial ☐ No iniciada | Commits del 10 nov en `test/s4-front-nixon` y `test/s5-front-nixon` (sin PR al cierre) |

**Puntos o horas planeados vs. logrados:** no estimamos en puntos este sprint; se planeó por capa y semana (`docs/matriz-rotacion.md`).

## 2. ¿Qué salió bien? (mantener)

- **Gabriel:**
  - Pasé por las cuatro capas, y cada una me enseñó algo distinto. Con la BD real aparecieron dos defectos que ninguna prueba con `vi.mock` podía ver (DEF-01 y DEF-02).
  - Hicimos **mutaciones** para comprobar que cada prueba detecta su error: revertir la corrección y ver la prueba fallar con el mensaje exacto. Ahora confío en las pruebas porque las vi fallar.
  - El CI con umbral de cobertura que solo sube nos obligó a no retroceder: el backend pasó de 30,84 % a 66,49 %.
- **Nixon:**
- **David:**
  - Las pruebas de seguridad del API (PR #6) encontraron un hueco real: crear, editar o desactivar usuarios no exigía el permiso del módulo (DEF-04). Lo corregimos antes de que llegara a producción.
  - Con el reloj simulado (`vi.useFakeTimers`) apareció que "vencido" se calculaba con la fecha UTC y no la de Colombia, así que en la noche las notificaciones cambiaban de día antes de tiempo (DEF-08).
  - En la semana 6 escribí primero las pruebas de pedidos contra MySQL real y las vi fallar (9 de 15) antes de tocar el controlador. Así cada corrección quedó amarrada a la prueba que la exige.

## 3. ¿Qué salió mal o se puede mejorar? (cambiar)

| Problema | Causa | Efecto en el sprint |
|---|---|---|
| (Gabriel) Mis PRs de pruebas tuve que rehacerlos en ramas nuevas (`-clean`, `-clean2`) | Las ramas de pruebas salieron de `gabriel/develop` y arrastraban commits de funcionalidades que no tenían que ver | Los 4 PRs se integraron juntos el 10 nov y no semana a semana, y la revisión fue más lenta |
| (Gabriel) La cobertura del frontend decía 97 % y era 3 % | `vite.config.js` solo medía los archivos que tocaba alguna prueba, no `src/**` | Durante semanas creímos que el frontend estaba bien probado. Al corregirlo, el umbral tuvo que **bajar** a la cifra real |
| (Gabriel) Mezclé funcionalidades grandes con trabajo de pruebas en la misma semana | Los requisitos de permisos, tiempos y reportes estaban pendientes para T6 | Commits `feat` muy grandes el 6 nov, difíciles de revisar |
| (Nixon) | | |
| (David) Hice las semanas 1 a 5 del bootcamp casi seguidas | Empecé atrasado y tuve que ponerme al día | Mis PRs #3 a #7 se revisaron todos juntos el 10 nov, no semana a semana |
| (David) El PR #16 (semana 6) quedó abierto sin revisión | Lo abrí desde una rama `test/...` aparte y nadie alcanzó a revisarlo antes de los cambios grandes del 20 nov | Quedó en conflicto con `develop`; tuve que rehacer la semana 6 sobre el código nuevo en `david/develop` (PR #20) y cerrar el #16 |

## 4. Reflexión sobre el proceso de pruebas ⭐

**4.1 ¿Qué probamos este sprint y en qué capa?**

| Integrante | Capa | Qué probó | PR |
|---|---|---|---|
| Gabriel | E2E · Front · API · BD | Crear cliente (E2E); permisos y sesión (Front); reglas de Programación `validarTurnoInterno` (API, 12 pruebas); clientes contra MySQL real (BD, 5 pruebas) | #12, #13, #15, #14 |
| Nixon | Front | Contrato del API y dobles MSW con validaciones | Ramas `test/s4-front-nixon`, `test/s5-front-nixon` |
| David | API · Front · E2E · BD | Utilidades y controladores; componente Login; seguridad y contrato de errores del API; correo de recuperación y reloj simulado; pedidos contra MySQL real (16 pruebas) | #4, #5, #6, #7, #16 (rehecho en #20) |

**4.2 Cobertura al inicio y al cierre del sprint**

| App | Inicio | Cierre | ¿Subió el umbral del CI? |
|---|---|---|---|
| Backend | 30,84 % | 66,49 % | ☒ Sí ☐ No (30 → 50 → 60 → 66 %) |
| Frontend | 88,88 % reportado (falso) | 3,13 % real | ☐ Sí ☒ No (se corrigió a la cifra real: 3 %) |

**4.3 Defectos que encontraron las pruebas**

| Defecto | ¿Qué prueba lo encontró? | Severidad | ¿Se corrigió y se volvió a ejecutar? |
|---|---|---|---|
| DEF-01 (#33): un NIT duplicado respondía "El código de cliente ya existe" | Integración de clientes con MySQL real (Gabriel) | ☐ Alta ☒ Media ☐ Baja | ☒ Sí ☐ No. `31a4954`; se revirtió el fix para ver fallar la prueba |
| DEF-02 (#34): un nombre de 121+ caracteres respondía 500 | Integración de clientes con MySQL real (Gabriel) | ☐ Alta ☒ Media ☐ Baja | ☒ Sí ☐ No. `31a4954` |
| DEF-04 (#36): crear, editar o desactivar usuarios no exigía el permiso del módulo | Pruebas de seguridad del API (David, PR #6) | ☒ Alta ☐ Media ☐ Baja | ☒ Sí ☐ No. `8e448e4` |
| DEF-07 (#37): la cobertura del frontend era 97 % falso | Revisión del informe de cobertura (Gabriel) | ☐ Alta ☒ Media ☐ Baja | ☒ Sí ☐ No. `aded1ee` |
| DEF-08 (#38): "vencido" se calculaba con la fecha UTC | Notificaciones con reloj simulado (David, PR #7) | ☐ Alta ☒ Media ☐ Baja | ☒ Sí ☐ No. `a1c8143` |
| Un `PUT` de pedidos sin `id_cliente` le borraba el cliente al pedido (respondía 200) | Integración de pedidos con MySQL real (David) | ☒ Alta ☐ Media ☐ Baja | ☒ Sí ☐ No. `54d0cdb` (PR #20); la prueba falla sin la corrección |
| Un `id_detalle` enviado como texto duplicaba el ítem del pedido | Integración de pedidos con MySQL real (David) | ☐ Alta ☒ Media ☐ Baja | ☒ Sí ☐ No. `54d0cdb` (PR #20) |
| Un estado de ítem fuera del `ENUM` respondía 500 | Integración de pedidos con MySQL real (David) | ☐ Alta ☐ Media ☒ Baja | ☒ Sí ☐ No. `54d0cdb`: `WARN_DATA_TRUNCATED` se traduce a 400 en `errores.js` |

**4.4 ¿Qué aprendimos sobre cómo probar?**

- **Gabriel:**
  - Un doble de la BD responde lo que uno le dice, no lo que MySQL haría. Los dos defectos de clientes solo aparecieron contra el motor real, porque dependían de cuál `UNIQUE KEY` fallaba y del modo estricto (`ER_DATA_TOO_LONG`).
  - `vi.clearAllMocks()` no borra las respuestas encoladas con `mockResolvedValueOnce`. Al mutar una regla falló **otra** prueba distinta a la mutada, y parecía un error de la aplicación. Con `vi.resetAllMocks()` falló exactamente la que debía. Aprendí a desconfiar cuando falla la prueba equivocada.
  - Un número de cobertura no vale nada si no sabemos qué está midiendo.
- **Nixon:**
- **David:**
  - Un doble de la BD solo prueba lo que yo le digo. Contra MySQL real aparecieron las reglas que el mock no conoce: llaves foráneas, `ENUM`, longitudes de columna y el `ON DELETE RESTRICT` de actividades.
  - Para que una prueba de fechas sea repetible hay que controlar el reloj: la fecha "de hoy" se pasa como parámetro o se simula, si no la prueba cambia de resultado según la hora a la que se corra.
  - Una prueba vale cuando la he visto fallar: revertir la corrección (mutante) y comprobar que falla con el mensaje exacto.

**4.5 ¿Qué fue difícil de probar y por qué?**

- **Gabriel:**
  - Montar una BD de pruebas **desechable**. Tuve que agregar `DB_PORT` al pool (antes siempre usaba el 3306) y usar `tmpfs` en Docker. Además, `TRUNCATE` no funcionaba con las llaves foráneas y hubo que usar `DELETE`.
  - La E2E de crear cliente era intermitente porque varias corridas dejaban datos parecidos. Se corrigió buscando por un nombre único antes de verificar (`3617fb9`).
- **Nixon:**
- **David:**
  - Probar el correo de recuperación sin enviar correos reales. Hubo que separar el envío en una interfaz (`notificador`) para poder reemplazarla en las pruebas.
  - Las pruebas unitarias con `mockResolvedValueOnce` dependen del orden de las consultas: agregar una consulta al controlador rompe pruebas de otros casos.
  - La BD de pruebas en Docker: la primera corrida fallaba con "Connection lost" porque MySQL todavía estaba iniciando. Se resolvió esperando a que el contenedor quedara *healthy* (`docker compose up -d --wait`).

**4.6 ¿Las pruebas nos ahorraron trabajo o nos lo dieron?**

- **Gabriel:**
  - **Nos ahorraron:** DEF-04 era un hueco de seguridad (cualquier usuario con token podía crear usuarios). Lo encontraron las pruebas antes de llegar a producción.
  - **Nos dieron:** las pruebas unitarias dependen del **orden** de las consultas simuladas, así que agregar una consulta a un controlador obliga a ajustar pruebas de otros casos.
- **Nixon:**
- **David:**
  - **Nos ahorraron:** el `PUT` de pedidos sin `id_cliente` le borraba el cliente al pedido sin ningún aviso, y un `id_detalle` enviado como texto duplicaba el ítem. Son pérdidas de datos silenciosas que nadie habría notado probando a mano.
  - **Nos dieron:** las pruebas de pedidos de la semana 6 hubo que rehacerlas cuando cambió el esquema (varios puntos de entrega por ítem) y el manejo de errores (RNF-06).

## 5. Acciones para el próximo sprint

| Acción | Responsable | Cómo sabremos que se cumplió |
|---|---|---|
| Subir la cobertura de `programacion.controller.js` (el módulo crítico, 32 %) por encima del 50 % | Gabriel | Informe de cobertura con Programación ≥ 50 % |
| Registrar los defectos como issues de GitHub con severidad y estado | Gabriel | Etiquetas `severidad: *` y un issue por defecto |
| Subir la cobertura real del frontend por encima del 3 % | Nixon | Umbral del frontend > 3 % en `vite.config.js` |
| Abrir PR de cada rama de pruebas al terminar la semana y revisar los PR del equipo en menos de 2 días | Todos | Ninguna rama de pruebas sin PR al cierre del sprint |

**Revisión de las acciones del sprint anterior:** es la primera retrospectiva del ciclo de pruebas de T6, así que no hay acciones anteriores.

## 6. Firmas

| Integrante | Rol | Firma |
|---|---|---|
| Gabriel Alejandro Leal | Product Owner | |
| Nixon Hernán Alejo | Scrum Master | |
| David Esteban Alejo | Desarrollador | David Esteban Alejo |
