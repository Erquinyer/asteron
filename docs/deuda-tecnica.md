# Deuda técnica y reflexión sobre los backends

> Asteron · cierre de T6 · 1 dic 2026. Se revisa al inicio de cada sprint: lo que se pague se marca ✅ con su PR.

## 1. Cómo priorizamos

- **Prioridad:** **P1** = arreglar antes de producción · **P2** = durante T7 · **P3** = cuando haya tiempo.
- **Impacto:** qué le pasa a Macromet o al equipo si no se paga.
- **Esfuerzo:** S = horas · M = 1–2 días · L = más de 2 días.

## 2. Deuda registrada

| # | Prioridad | Deuda | Impacto | Esfuerzo | Dónde | Responsable sugerido |
|---|---|---|---|---|---|---|
| 1 | ~~**P1**~~ ✅ | ~~El código `EMP-NNN` se repite cuando se crean usuarios al mismo tiempo, y se atasca después de `EMP-999`~~ ([#25](https://github.com/Erquinyer/asteron/issues/25), severidad Alta). **Resuelto el 3 dic 2026** (DEF-11): orden por número y reintento ante el choque, con pruebas que fallan sin la corrección. | Después del usuario 999, ningún usuario sin código se puede crear (responde 409). | S | `usuarios.controller.js` → `create` | Gabriel |
| 2 | **P1** | `docker-compose.prod.yml` y Caddy nunca se han ejecutado de verdad. | El primer despliegue puede fallar en certificados, CSP o permisos de MySQL. | M | `docker-compose.prod.yml`, `Caddyfile` | Gabriel |
| 3 | **P1** | El correo de datos personales de la política Ley 1581 es provisional (`CORREO_DATOS`). | La política publicada no sirve hasta tener el correo real de Macromet. | S | `PoliticaDatos.jsx` | Gabriel, con Macromet |
| 4 | **P2** | La cobertura del frontend es del 7,3 % (backend: 78,7 %). | Una regresión en pantallas (Proyectos, Programación) solo la detecta una E2E o un usuario. | L | `frontend/src/pages/` | Nixon (capa Front) |
| 5 | **P2** | Las pruebas de integración con MySQL real solo corren en local con Docker, no en el CI. | En la corrida de T6 no se ejecutaron. Un error que solo aparece con MySQL real (como DEF-01 y DEF-02) puede llegar a `develop`. | M | `.github/workflows/tests.yml`, `backend/tests/integration/` | David (capa BD) |
| 6 | **P2** | `programacion.controller.js update` repite a mano las reglas de `validarTurnoInterno`. | Si una regla cambia en un lado y no en el otro, editar una actividad permite lo que crearla prohíbe. | M | `programacion.controller.js` | Gabriel |
| 7 | **P2** | `pnpm lint` falla: revisa `ios/`, `android/` y `coverage/` (archivos generados) y hay 30 errores en `src/` (variables sin usar, `setState` dentro de `useEffect`, componentes creados dentro del render). El backend no tiene linter. | Ruido que esconde errores reales; los componentes creados en el render se vuelven a montar en cada pintado. | S–M | `frontend/eslint.config.js`, `frontend/src/` | Nixon |
| 8 | **P2** | Las pruebas unitarias alimentan `pool.query` en orden (`mockResolvedValueOnce`). | Agregar una consulta a un controlador rompe pruebas que no tienen nada que ver. Ya pasó con la bitácora y con los permisos. | M | `backend/tests/` | David |
| 9 | **P3** | El costo de mano de obra usa el `valor_hora` **actual** del rol, sin historial. | Si se reactivan los costos (RF-17), los reportes de meses pasados cambian cuando sube el valor hora. | M | `reportes.controller.js`, tabla `roles` | — |
| 10 | **P3** | El contraste de colores (RNF-14) no se midió con una herramienta automática. | Puede haber textos poco legibles en modo oscuro. | S | Lighthouse de Chrome | Nixon |
| 11 | **P3** | Un dato extraño en `seed.js`: el turno 50 está ligado a "Pintura y acabados", una fase que no admite turnos. | Confunde en las demostraciones. | S | `backend/scripts/seed.js` | — |
| 12 | **P3** | Documentos desactualizados: la Propuesta Técnica (HTML Vanilla), la nota "No probado en este equipo" del README sobre Docker, y la hoja *Hitos* habla de Spring Boot y FastAPI como si estuvieran en este repositorio. | Quien lea esos documentos se forma una idea equivocada del sistema. | S | `README.md`, `docs/proyecto/`, `docs/requisitos/` | Gabriel |

**Deuda ya pagada en T6** (para que se vea que la lista se mueve):

| Deuda | Cómo se pagó |
|---|---|
| Había 8 PR de pruebas abiertos desde el 17–18 nov y ramas sin PR | El 1 dic se integraron #20, #22, #23 y #31; se cerraron #21 y #27 (ya resueltos por otra vía); las ramas sin PR quedaron archivadas como etiquetas `archivo/*`. Quedan #17 y #24 esperando revisión |
| Programación tenía 38,8 % de cobertura | 30 pruebas nuevas, sube a 70,3 % (`0fbc23a`) |
| La cobertura del frontend se reportaba en 97 % y era 3 % | Se mide `src/**` (`aded1ee`, #37) |
| Recuperar la contraseña respondía 500 en toda base de datos | Tabla `password_reset_tokens` en el esquema y en la migración (`c5a19c7`, #35) |
| Cada controlador manejaba los errores a su manera y algunos devolvían SQL | `utils/errores.js`, RNF-06 |
| `pedidos.update` borraba y recreaba los ítems, lo que borraba en cascada las fases del proyecto | Sincronización en el lugar (`CLAUDE.md`) |

## 3. Reflexión comparativa de los backends

> En el programa ADSO construimos cuatro backends. Este repositorio solo contiene el cuarto. De los anteriores conservamos lo que dice la hoja *Hitos del proyecto*; **el código ya no lo tenemos**, así que la comparación es de enfoque y de lo que aprendimos, no de métricas.

| | 1. Spring Boot (Java) | 2. FastAPI (Python, curso ADSO) | 3. Primera API Node/Express (Railway) | 4. **Asteron (Node/Express + MySQL)** |
|---|---|---|---|---|
| Alcance | 12 entidades con repositorios, servicios y controladores | API en capas sobre MySQL | API desplegada en Railway | 15 controladores, reglas de negocio de planta y producción |
| Validación | Validaciones (según *Hitos*) | Esquemas de Pydantic (propio de FastAPI) | Sin registro | Validación en el controlador + restricciones de MySQL traducidas por `responderError` |
| Errores | `GlobalExceptionHandler` | Sin registro | Sin registro | Un solo punto: `utils/errores.js` con `ErrorApp` (equivale al `GlobalExceptionHandler`) |
| Seguridad | `SecurityConfig` | Sin registro | Sin registro | JWT + permisos por **acción** en el servidor (`requireAccion`), límites de intentos, helmet, CORS por entorno |
| Documentación | Swagger / OpenAPI (según *Hitos*) | OpenAPI que FastAPI genera solo | Sin registro | OpenAPI escrito a mano y **verificado contra las rutas reales** (`pnpm verificar-openapi`) |
| Pruebas | Sin registro | Sin registro | Sin registro | 343 pruebas de backend, integración con MySQL real, Postman y E2E |
| Despliegue | — | — | Railway (`asteron-api-production.up.railway.app`) | Docker Compose + Caddy (HTTPS) en un VPS, para cumplir el 99 % |

"Sin registro" significa que no quedó evidencia en el repositorio ni en la hoja *Hitos*; no significa que no existiera.

**Qué aprendimos al pasar de uno a otro:**

1. **Lo que los frameworks dan gratis hay que hacerlo a propósito en Express.** Spring tenía `GlobalExceptionHandler` y FastAPI tenía Pydantic. En Express, al principio cada controlador respondía sus errores a su manera, y algunos devolvían el mensaje de MySQL. Centralizarlo en `responderError` (RNF-06) fue recuperar lo que Spring ya traía.
2. **La seguridad por pantalla no basta.** En los primeros backends el control era "¿tiene token?". En Asteron, las pruebas de la semana 4 encontraron que cualquier usuario con token podía crear usuarios (DEF-04). Desde entonces, **cada ruta declara su permiso** y el frontend solo oculta botones.
3. **Swagger automático frente a escrito a mano.** FastAPI y springdoc generan la documentación a partir del código. En Express la escribimos a mano, y por eso pusimos `verificar-openapi`: sin él, la documentación se desactualiza en silencio.
4. **Desplegar no es lo mismo que estar disponible.** Ya tuvimos una API desplegada en Railway. Para Asteron, al revisar RNF-15 (99 %), vimos que los planes gratuitos de este tipo de plataformas apagan el servicio cuando no tiene uso y no guardan archivos como las fotos. Por eso elegimos un servidor propio con volúmenes.
5. **El cuarto backend es el primero con un proceso de pruebas documentado.** Es la diferencia más grande: los defectos de clientes (DEF-01 y DEF-02), de permisos (DEF-04) y de concurrencia (#25) existían sin que nadie los notara hasta que hubo pruebas que los buscaran.

> **Para el equipo:** si recuerdan algo concreto de los backends 1 a 3 (qué fue difícil, cuánto tardaron), agréguenlo aquí. Esa experiencia es lo que el jurado quiere oír.
