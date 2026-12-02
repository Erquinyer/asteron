# Documentación de Asteron

Toda la documentación del proyecto está en esta carpeta. Las antiguas carpetas `Documentos Importantes/` y `Documentación Asteron/` se integraron aquí el 1 dic 2026: los Word y Excel se convirtieron a Markdown y los originales quedan en el historial de git.

## Orden para la sustentación (lista de chequeo T6)

Sigue la historia del proyecto: problema → cómo trabajamos → qué construimos → cómo lo probamos → qué falta. Los ítems 6 (IoT) y 14 (linter) no se califican.

| Paso | Qué mostrar | Archivo | Ítem T6 |
|---|---|---|---|
| 1 | **Problema y objetivos de Macromet** (introducción, problema, objetivos, alcance) | [`proyecto/informe-proyecto.md`](proyecto/informe-proyecto.md) | Contexto |
| 2 | **Cómo trabajamos:** Scrum, sprints e historias de usuario | [`gestion/metodologia-desarrollo.md`](gestion/metodologia-desarrollo.md) → [`gestion/historias-usuario.md`](gestion/historias-usuario.md) | D1 |
| 3 | **Sprints y retrospectivas** con la reflexión sobre las pruebas | [Jira: sprints 8, 9 y 10](https://asteron-macromet.atlassian.net/jira/software/projects/SCRUM/boards/1) (retrospectivas SCRUM-24 y SCRUM-25) + [`retrospectivas/`](retrospectivas/README.md) | 2 |
| 4 | **Visión de cierre:** qué queda en T6 y qué pasa a T7 | [`vision-cierre-t6.md`](vision-cierre-t6.md) | 1 |
| 5 | **Requisitos cumplidos:** RF 30/30, total 49/52 | [`requisitos/lista-chequeo-requisitos.md`](requisitos/lista-chequeo-requisitos.md) | Contexto |
| 6 | **Arquitectura** y responsabilidad del 4.° backend | [`arquitectura.md`](arquitectura.md) | 3, 5 |
| 7 | **Demo en vivo** del sistema completo (guion abajo) | Aplicación en `http://localhost:5173` | 4, 5 |
| 8 | **Plan de pruebas** y ambiente separado | [`pruebas/plan-de-pruebas.md`](pruebas/plan-de-pruebas.md) | 7 |
| 9 | **Matriz de casos** (47, positivos y negativos) | [`pruebas/matriz-casos-prueba.md`](pruebas/matriz-casos-prueba.md) | 8 |
| 10 | **Pruebas automatizadas:** cobertura y colección Postman | `cd backend && pnpm test:coverage` + [`pruebas/README.md`](pruebas/README.md) (Newman) | 9 |
| 11 | **Reporte de ejecución y defectos** con ciclo detectar → corregir → verificar | [Jira: tablero Asteron](https://asteron-macromet.atlassian.net/jira/software/projects/SCRUM/boards/1) (defectos tipo *Error*, sprints 8–10) + [`pruebas/reporte-ejecucion.md`](pruebas/reporte-ejecucion.md) | 10, 11 |
| 12 | **Documentación:** README, Swagger y commits | [`../README.md`](../README.md#pruebas), `http://localhost:3000/api/docs`, `git log --oneline` | 12, 13 |
| 13 | **Deuda técnica** y reflexión de los 4 backends | [`deuda-tecnica.md`](deuda-tecnica.md) | 15 |

### Guion sugerido para la demo (paso 7)

Arranca el backend (`cd backend && pnpm dev`, puerto 3000) y el frontend (`cd frontend && pnpm dev`, puerto 5173), cada uno en su propia terminal.

1. **Login** como `admin@macromet.com.co` / `admin2026`: dashboard con indicadores.
2. **Pedidos:** crea un pedido con dos productos y luego "crear proyecto asociado".
3. **Proyectos:** abre el proyecto. Se ven las fases por producto, el resumen por fase y el Kanban.
4. **Programación:** programa una actividad. El operario ocupado ese día no aparece en la lista.
5. **Iniciar y completar** la actividad. El avance de la fase se recalcula solo.
6. **Evidencia fotográfica:** sube una foto a la fase.
7. **Reportes:** horas por proyecto y exportación a Excel o PDF.
8. **Permisos:** cierra sesión y entra como `soldador1@macromet.com.co` / `operario2026`. Muestra que solo ve sus módulos.

## Mapa de la carpeta

```
docs/
├── README.md                     ← este índice
├── arquitectura.md               ← diagramas y capas del sistema
├── vision-cierre-t6.md           ← qué queda en T6 y qué pasa a T7
├── deuda-tecnica.md              ← deuda priorizada + reflexión de los backends
├── proyecto/
│   ├── informe-proyecto.md       ← informe v2: análisis, BD (diccionario y ER), arquitectura, requisitos y casos de uso
│   ├── propuesta-tecnica.md      ← propuesta técnica de jun 2025
│   ├── app-movil.md              ← app iOS/Android con Capacitor
│   ├── app-movil-analisis.md     ← análisis y diseño de la nueva interfaz móvil (fases)
│   └── img/                      ← diagramas del informe y pantallas móviles (img/movil/)
├── gestion/
│   ├── metodologia-desarrollo.md
│   ├── historias-usuario.md      ← HU-01 a HU-28 con criterios de aceptación
│   ├── priorizacion.md
│   ├── calculo-horas.md          ← capacidad y velocidad por sprint
│   ├── costos.md                 ← estimación de costos por sprint
│   ├── daily-scrum.md
│   └── calificacion-instructor-jun-2026.md  ← retroalimentación del instructor (junio)
├── requisitos/
│   └── lista-chequeo-requisitos.md  ← RF/RNF con estado y nota (antes .xlsx)
├── pruebas/                      ← plan, matriz, reporte, Postman (T6)
├── retrospectivas/               ← sprints 8 y 9 + plantilla
├── retos/                        ← hallazgos de pruebas por semana
├── matriz-rotacion.md            ← capas de prueba por integrante y semana
├── prueba-rendimiento.md         ← prueba de carga (RNF-08, RNF-09)
└── marca/                        ← logos de Asteron
```
