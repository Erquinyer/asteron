# Visión de cierre T6 → T7

> Asteron · Ficha 3228973 · 1 dic 2026 · Equipo: Gabriel Leal (Product Owner), Nixon Alejo (Scrum Master), David Alejo (Desarrollador).
> Fuente de los números: [`requisitos/lista-chequeo-requisitos.md`](requisitos/lista-chequeo-requisitos.md) y [`pruebas/reporte-ejecucion.md`](pruebas/reporte-ejecucion.md).

## 1. Qué queda terminado en T6

**Construcción:** los 30 requisitos funcionales del alcance están hechos (**RF 30/30**). En total cumplimos **49 de 52 requisitos (94,2 %)**; la meta era el 85 %. RF-17 (costo de mano de obra) salió del alcance del MVP por decisión del equipo: el código existe, pero está apagado con `COSTOS_HABILITADOS = false`.

| Módulo | Estado |
|---|---|
| Usuarios, roles y permisos por acción (RBAC en servidor) | ✅ |
| Clientes y pedidos (varias direcciones, varios puntos de entrega por producto) | ✅ |
| Proyectos con fases por ítem, Kanban y avance automático | ✅ |
| Programación de planta (pendientes, día/semana/mes, importación Excel/CSV, tiempos reales) | ✅ |
| Maquinaria y mantenimientos programados | ✅ |
| Evidencia fotográfica | ✅ |
| Alertas por rol | ✅ |
| Reportes con exportación a Excel y PDF; tablero | ✅ |
| Seguridad y cumplimiento: errores centralizados, Ley 1581, bitácora, respaldos, accesibilidad | ✅ |
| Configuración de producción (Docker Compose + Caddy + HTTPS) | ✅ escrita, **sin desplegar** |

**Pruebas:**

| Entregable | Resultado |
|---|---|
| Plan de pruebas con ambiente separado | [`pruebas/plan-de-pruebas.md`](pruebas/plan-de-pruebas.md) |
| Matriz de casos | 47 casos, positivos y negativos |
| Pruebas automatizadas | 343 de backend + 48 de frontend, todas pasan. Cobertura de backend 78,7 %; Programación (módulo crítico) 70,3 % |
| API de caja negra | Postman/Newman: 29 peticiones, 59 validaciones, 0 fallos |
| E2E | Playwright, en el CI de cada PR desde el 1 dic: login, crear cliente, registrar un pedido (con permisos y tiempos difíciles). "Programar un turno" (PR #24) pasa en el CI y espera la aprobación de David |
| Defectos | 11 registrados con severidad en GitHub; 10 corregidos y verificados |

## 2. Lo que se lleva a T7, y por qué

Somos honestos con lo que **no** está terminado:

| Pendiente | Por qué no está en T6 | Cómo se cierra en T7 |
|---|---|---|
| **RNF-03 HTTPS** y **RNF-21 despliegue en la nube** | La configuración existe, pero falta contratar el servidor y el dominio, y la decisión depende del equipo y de Macromet (costo, y si se usan datos reales o de prueba). | VPS con Docker Compose + Caddy siguiendo el README, sección "Despliegue en producción". La primera prueba real de `docker-compose.prod.yml` se hace ahí. |
| **RNF-15 disponibilidad 99 %** | No se puede medir sin un servidor en línea. | UptimeRobot contra `/api/health` cada 5 minutos, con varios días de datos como evidencia. |
| **#25 (severidad Alta):** el código `EMP-NNN` se repite en altas simultáneas | Lo encontró la E2E de la semana 7. La corrección cambia cómo se generan los códigos de empleado, y preferimos no hacerla con prisa antes de la sustentación. | Ordenar por número y reintentar ante `ER_DUP_ENTRY`, con una prueba de concurrencia. |
| Integración con MySQL real (CP-INT-01 a 05) en esta corrida | Docker estaba apagado el día de la ejecución. La última corrida, en la semana 6, pasó 5/5. | Correrla en el CI con un servicio MySQL, para que no dependa de un equipo local. |
| CP-MAN-01: recuperar la contraseña con un correo real | Requiere un buzón y credenciales SMTP del equipo. | Probarla en el servidor de producción. |
| Cobertura del frontend (7,3 %) | Priorizamos backend y E2E, porque ahí viven las reglas de negocio. | Ver [`deuda-tecnica.md`](deuda-tecnica.md). |
| Confirmaciones con Macromet | El correo de datos personales de la política (Ley 1581) es provisional, y falta confirmar que "Ejecutivo Comercial" es el cargo del Asesor Comercial. | Reunión con Macromet antes de salir a producción. |

## 3. Riesgos para T7

- **Datos reales en la nube:** subir datos de Macromet a un servidor fuera de Colombia es una transferencia internacional (Ley 1581, art. 26). Necesitamos autorización de Macromet y declararlo en la política. Mientras tanto, se usarán datos de prueba.
- **El despliegue nunca se ha probado de punta a punta:** pueden aparecer problemas de certificados, de CSP o de permisos del usuario de MySQL. Reservamos tiempo para eso.
- **Rama protegida con un solo aprobador disponible:** si David no puede revisar, un PR se queda esperando. Acordar quién revisa si alguien no está.

## 4. Criterio de "terminado" para T7

T7 se da por cerrado cuando:

- La aplicación responde por HTTPS en un dominio real.
- Hay una semana de monitoreo con un 99 % o más de disponibilidad en horario de planta.
- ✅ El #25 está cerrado con su prueba (3 dic 2026, DEF-11).
- Las pruebas de integración corren en el CI.
- La lista de requisitos llega a 52/52.
