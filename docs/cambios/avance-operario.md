# Solicitud de cambio SC-04 · El operario ajusta el avance de sus actividades

| | |
|---|---|
| **Fecha** | 2 dic 2026 |
| **Solicita** | Gabriel Leal (Product Owner), en el análisis de la app móvil (decisión 1 de la sección 7.1) |
| **Módulo** | Programación de planta |
| **Depende de** | [SC-01](equipo-al-iniciar.md) (el operario inicia y completa las suyas) y [SC-03](operario-solo-sus-actividades.md) (solo ve las suyas) |
| **Requisitos afectados** | RF-14, RF-04, RNF-04; historia HU-19 |
| **Estado** | Implementado (PR #63 y #64) |
| **Jira** | [SCRUM-41](https://asteron-macromet.atlassian.net/browse/SCRUM-41) |

## 1. Qué se encontró

La historia **HU-19** dice: "Como operario, quiero actualizar el avance de mi actividad para que el supervisor vea el progreso en tiempo real". Pero `PATCH /programacion/:id/avance` solo lo permitía a la coordinación de planta: el operario recibía **403**. En actividades largas (una soldadura de dos días) el coordinador no tenía cómo saber el avance sin preguntar.

## 2. Qué se cambia

| Quién | Antes | Ahora |
|---|---|---|
| Coordinación de planta (`ROLES_PROGRAMACION`) | Con la acción `editar` | Igual |
| Operario asignado | 403 | Puede ajustar el avance **solo de sus actividades** |
| Operario, actividad de otro | 403 | 403 "Solo puedes ajustar el avance de tus propias actividades" |

- Nuevo middleware `requireAvanceTurno` en `middlewares/requirePlantScheduler.js`, con la misma idea de `requireEstadoTurno`.
- Las reglas del controlador `updateAvance` no cambian y aplican a todos: la actividad debe estar **en curso** (400 si no), el avance queda entre 0 y 99 % (el 100 % se reserva para "Completar") y el avance de la fase se recalcula solo (`recomputeFase`).
- En la web, el control "Avance de la actividad" del detalle aparece también para el operario en sus actividades en curso (`puedeOperar`).
- La app móvil lo usará en la tarjeta de la actividad en curso ([análisis](../proyecto/app-movil-analisis.md), sección 10.2).

```mermaid
flowchart TD
    A["PATCH /programacion/:id/avance"] --> B{¿Rol de coordinación?}
    B -- sí --> C{¿Tiene la acción editar?}
    C -- no --> X1[403]
    C -- sí --> D[updateAvance]
    B -- no --> E{¿Existe la actividad?}
    E -- no --> X2[404]
    E -- sí --> F{¿Es su actividad?}
    F -- no --> X3[403]
    F -- sí --> D
    D --> G{¿Está en curso?}
    G -- no --> X4[400]
    G -- sí --> H[Guarda 0–99 % y recalcula la fase]
```

## 3. Viabilidad

Sin cambio de esquema, sin migración y sin variables nuevas. La ruta y el cuerpo de la petición son los mismos: solo cambia quién puede usarla.

## 4. Pruebas

`backend/tests/api/programacion.test.js` (5 pruebas nuevas):

- 200: el operario guarda el avance de su actividad en curso.
- 403: actividad de otro operario, sin tocar el avance.
- 404: la actividad no existe.
- 400: su actividad todavía no está en curso.
- La coordinación sigue necesitando la acción `editar` (403 sin ella).
