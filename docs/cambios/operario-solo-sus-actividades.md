# Solicitud de cambio SC-03 · El operario solo ve sus propias actividades

| | |
|---|---|
| **Fecha** | 1 dic 2026 |
| **Solicita** | Gabriel Leal (Product Owner), al probar con los usuarios operario 1, 2 y 3 |
| **Módulo** | Programación de planta (y la tarjeta "Programación de hoy" del Dashboard) |
| **Depende de** | [SC-01](equipo-al-iniciar.md) y [SC-02](varias-herramientas.md) |
| **Requisitos afectados** | RF-14, RNF-12 (seguridad: mínimo privilegio) |
| **Estado** | Implementado (PR #59 y #60; documentación #61 y #62) |
| **Jira** | [SCRUM-40](https://asteron-macromet.atlassian.net/browse/SCRUM-40) |

## 1. Qué se encontró

Un operario que entraba a Programación veía **todas** las actividades de la planta, también las asignadas a otros operarios. Aunque no podía iniciarlas ni completarlas (eso ya lo impedía `requireEstadoTurno`), sí veía a quién se le asignó cada trabajo, sus tiempos y sus correcciones.

## 2. Qué se cambia

La regla se aplica en el **servidor** (no basta con ocultarlo en pantalla: el API respondería igual a quien lo llame directamente):

| Endpoint | Coordinación de planta (`ROLES_PROGRAMACION`) | Operario |
|---|---|---|
| `GET /programacion` (día, semana, mes, Pendientes, `?proyecto=`) | Todas | Solo `id_operario` = el suyo |
| `GET /programacion/fase/:idFase` | Todas | Solo las suyas (quien tiene el módulo Proyectos, p. ej. Ejecutivo Comercial, sigue viendo todas en el detalle del proyecto) |
| `GET /programacion/:id/equipos` | Cualquiera | Solo la suya; otra responde **404** (no revela que existe) |
| `GET /programacion/:id/correcciones` | Cualquiera | Solo las de sus actividades |
| `GET /dashboard/stats` → `planta` | Todas las de hoy | Solo las suyas de hoy |

- `veTodaLaPlanta(req)` en `middlewares/requirePlantScheduler.js` decide quién ve todo (los mismos roles que programan).
- `tieneModulo(rol, modulos)` se extrajo de `requireModulo` para reutilizarlo en `getByFase`.
- Si el usuario no tiene rol de coordinación, el filtro se aplica siempre (falla cerrada).
- Las gráficas y KPIs agregados del Dashboard no cambian: son totales de la planta, no actividades de otra persona.

En pantalla, para el operario el título pasa a **"Mis actividades"** y se ocultan el contador "Sin operario" y la búsqueda por operario.

## 3. Viabilidad

Sin cambio de esquema, sin migración y sin variables nuevas. Solo lecturas: no altera cómo se crean, inician o completan las actividades.

## 4. Pruebas

- `backend/tests/programacion.controller.test.js`: operario filtrado en `getAll`, `getByFase`, `getEquipos` (404) y `getCorrecciones`; coordinación y roles con Proyectos sin filtro.
- `backend/tests/dashboard.controller.test.js`: "Programación de hoy" filtrada para el operario y completa para la coordinación.
- Prueba manual: entrar como `soldador1@macromet.com.co` y como otro operario y comprobar que cada uno ve solo lo suyo; como coordinador, ver todo.
