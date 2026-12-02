# Historias de usuario

> Convertido a Markdown el 1 dic 2026 desde `Documentación Asteron/1_Historias_Usuario_Asteron.xlsx`. El archivo original sigue en el historial de git.


| HU | Prioridad | Módulo | Operación |
|---|---|---|---|
| [HU-01 Crear Usuario](#hu-01-crear-usuario) | HIGH | RF1 - Módulo de Usuarios | CREATE |
| [HU-02 Consultar Usuarios](#hu-02-consultar-usuarios) | HIGH | RF1 - Módulo de Usuarios | READ |
| [HU-03 Modificar Usuario](#hu-03-modificar-usuario) | HIGH | RF1 - Módulo de Usuarios | UPDATE |
| [HU-04 Inactivar Usuario](#hu-04-inactivar-usuario) | HIGH | RF1 - Módulo de Usuarios | DELETE (lógico) |
| [HU-05 Crear Empleado](#hu-05-crear-empleado) | HIGH | RF2 - Módulo de Empleados | CREATE |
| [HU-06 Consultar Empleados](#hu-06-consultar-empleados) | HIGH | RF2 - Módulo de Empleados | READ |
| [HU-07 Modificar Empleado](#hu-07-modificar-empleado) | MEDIUM | RF2 - Módulo de Empleados | UPDATE |
| [HU-08 Inactivar Empleado](#hu-08-inactivar-empleado) | MEDIUM | RF2 - Módulo de Empleados | DELETE (lógico) |
| [HU-09 Crear Proyecto](#hu-09-crear-proyecto) | HIGH | RF3 - Módulo de Proyectos | CREATE |
| [HU-10 Consultar Proyectos](#hu-10-consultar-proyectos) | HIGH | RF3 - Módulo de Proyectos | READ |
| [HU-11 Actualizar Estado Proyecto](#hu-11-actualizar-estado-proyecto) | HIGH | RF3 - Módulo de Proyectos | UPDATE |
| [HU-12 Cancelar Proyecto](#hu-12-cancelar-proyecto) | MEDIUM | RF3 - Módulo de Proyectos | DELETE (lógico) |
| [HU-13 Subir Plano](#hu-13-subir-plano) | HIGH | RF4 - Módulo de Planos | CREATE |
| [HU-14 Consultar Planos](#hu-14-consultar-planos) | HIGH | RF4 - Módulo de Planos | READ |
| [HU-15 Versionar Plano](#hu-15-versionar-plano) | HIGH | RF4 - Módulo de Planos | UPDATE |
| [HU-16 Inactivar Versión Plano](#hu-16-inactivar-versión-plano) | MEDIUM | RF4 - Módulo de Planos | DELETE (lógico) |
| [HU-17 Registrar Actividad](#hu-17-registrar-actividad) | HIGH | RF5 - Módulo de Actividades | CREATE |
| [HU-18 Consultar Actividades](#hu-18-consultar-actividades) | HIGH | RF5 - Módulo de Actividades | READ |
| [HU-19 Actualizar Avance Actividad](#hu-19-actualizar-avance-actividad) | HIGH | RF5 - Módulo de Actividades | UPDATE |
| [HU-20 Cancelar Actividad](#hu-20-cancelar-actividad) | MEDIUM | RF5 - Módulo de Actividades | DELETE (lógico) |
| [HU-21 Subir Fotografía](#hu-21-subir-fotografía) | MEDIUM | RF6 - Registro Fotográfico | CREATE |
| [HU-22 Consultar Fotografías](#hu-22-consultar-fotografías) | MEDIUM | RF6 - Registro Fotográfico | READ |
| [HU-23 Editar Descripción Foto](#hu-23-editar-descripción-foto) | LOW | RF6 - Registro Fotográfico | UPDATE |
| [HU-24 Eliminar Fotografía](#hu-24-eliminar-fotografía) | LOW | RF6 - Registro Fotográfico | DELETE |
| [HU-25 Registrar Tiempo](#hu-25-registrar-tiempo) | HIGH | RF7 - Control de Tiempos | CREATE |
| [HU-26 Consultar Tiempos](#hu-26-consultar-tiempos) | HIGH | RF7 - Control de Tiempos | READ |
| [HU-27 Corregir Registro Tiempo](#hu-27-corregir-registro-tiempo) | MEDIUM | RF7 - Control de Tiempos | UPDATE |
| [HU-28 Anular Registro Tiempo](#hu-28-anular-registro-tiempo) | MEDIUM | RF7 - Control de Tiempos | DELETE (lógico) |

## HU-01 Crear Usuario

> Como administrador, quiero registrar nuevos usuarios con su rol asignado para controlar quién accede al sistema.

**Prioridad:** HIGH · **Módulo:** RF1 - Módulo de Usuarios · **Operación:** CREATE

**Criterios de aceptación:**

1. El sistema debe solicitar nombre, correo, contraseña y rol.
2. No debe permitir registrar un correo ya existente.
3. Al registrar exitosamente, el usuario debe quedar activo.
4. Debe mostrar mensaje de confirmación al guardar.
5. Solo el administrador puede crear usuarios.

## HU-02 Consultar Usuarios

> Como administrador, quiero consultar el listado de usuarios activos e inactivos para tener control sobre los accesos.

**Prioridad:** HIGH · **Módulo:** RF1 - Módulo de Usuarios · **Operación:** READ

**Criterios de aceptación:**

1. Debe mostrar listado con nombre, correo, rol y estado.
2. Debe permitir filtrar por estado (activo/inactivo).
3. Debe permitir buscar por nombre o correo.
4. Solo el administrador puede ver el listado completo.
5. La consulta debe cargarse en menos de 3 segundos.

## HU-03 Modificar Usuario

> Como administrador, quiero modificar los datos de un usuario para mantener la información actualizada.

**Prioridad:** HIGH · **Módulo:** RF1 - Módulo de Usuarios · **Operación:** UPDATE

**Criterios de aceptación:**

1. Debe permitir editar nombre, correo y rol.
2. No debe permitir dejar campos obligatorios vacíos.
3. Debe mostrar mensaje de confirmación al guardar cambios.
4. El historial de cambios debe quedar registrado.
5. Solo el administrador puede editar usuarios.

## HU-04 Inactivar Usuario

> Como administrador, quiero inactivar un usuario para revocar su acceso sin eliminar su historial.

**Prioridad:** HIGH · **Módulo:** RF1 - Módulo de Usuarios · **Operación:** DELETE (lógico)

**Criterios de aceptación:**

1. Debe mostrar confirmación antes de inactivar.
2. El usuario inactivado no debe poder iniciar sesión.
3. El historial del usuario debe conservarse.
4. Debe quedar registrado quién realizó la inactivación.
5. Solo el administrador puede inactivar usuarios.

## HU-05 Crear Empleado

> Como administrador, quiero registrar nuevos empleados con su cargo y área para gestionar el personal de la planta.

**Prioridad:** HIGH · **Módulo:** RF2 - Módulo de Empleados · **Operación:** CREATE

**Criterios de aceptación:**

1. Debe solicitar nombre, cargo, área y estado.
2. No debe permitir duplicar número de documento.
3. El empleado debe quedar activo al registrarse.
4. Debe mostrar confirmación de registro exitoso.
5. Solo el administrador puede registrar empleados.

## HU-06 Consultar Empleados

> Como supervisor, quiero consultar los empleados por área para saber quién está disponible en cada momento.

**Prioridad:** HIGH · **Módulo:** RF2 - Módulo de Empleados · **Operación:** READ

**Criterios de aceptación:**

1. Debe permitir filtrar empleados por área y cargo.
2. Debe mostrar estado (activo/inactivo) de cada empleado.
3. Debe mostrar nombre, cargo y área de cada empleado.
4. La búsqueda debe funcionar en tiempo real.
5. Supervisor y administrador pueden consultar.

## HU-07 Modificar Empleado

> Como administrador, quiero modificar los datos de un empleado para mantener la información del personal al día.

**Prioridad:** MEDIUM · **Módulo:** RF2 - Módulo de Empleados · **Operación:** UPDATE

**Criterios de aceptación:**

1. Debe permitir editar nombre, cargo y área.
2. No debe dejar campos obligatorios vacíos.
3. Debe mostrar confirmación al guardar cambios.
4. El registro del cambio debe quedar en el historial.
5. Solo el administrador puede editar empleados.

## HU-08 Inactivar Empleado

> Como administrador, quiero inactivar un empleado para retirarlo del sistema sin perder su historial.

**Prioridad:** MEDIUM · **Módulo:** RF2 - Módulo de Empleados · **Operación:** DELETE (lógico)

**Criterios de aceptación:**

1. Debe pedir confirmación antes de inactivar.
2. El empleado inactivado no debe aparecer en asignaciones.
3. Su historial de actividades debe conservarse.
4. Debe registrar quién y cuándo realizó la inactivación.
5. Solo el administrador puede inactivar empleados.

## HU-09 Crear Proyecto

> Como supervisor, quiero abrir un nuevo proyecto con descripción, fechas y cliente para iniciar su seguimiento.

**Prioridad:** HIGH · **Módulo:** RF3 - Módulo de Proyectos · **Operación:** CREATE

**Criterios de aceptación:**

1. Debe solicitar nombre, descripción, fechas y cliente.
2. No debe permitir fechas de fin anteriores a la de inicio.
3. El proyecto debe crearse en estado 'Planeado'.
4. Debe mostrar confirmación al guardar el proyecto.
5. Supervisor y administrador pueden crear proyectos.

## HU-10 Consultar Proyectos

> Como jefe de planta, quiero consultar los proyectos por estado para saber cuáles están activos o finalizados.

**Prioridad:** HIGH · **Módulo:** RF3 - Módulo de Proyectos · **Operación:** READ

**Criterios de aceptación:**

1. Debe filtrar por estado: Planeado, En progreso, Finalizado, Cancelado.
2. Debe mostrar nombre, cliente, fechas y responsable.
3. Debe permitir buscar proyecto por nombre o cliente.
4. La consulta debe reflejar el estado en tiempo real.
5. Todos los roles pueden consultar proyectos.

## HU-11 Actualizar Estado Proyecto

> Como supervisor, quiero cambiar el estado de un proyecto para reflejar su avance real en el sistema.

**Prioridad:** HIGH · **Módulo:** RF3 - Módulo de Proyectos · **Operación:** UPDATE

**Criterios de aceptación:**

1. Debe permitir cambiar entre los 4 estados del proyecto.
2. Debe mostrar confirmación antes de cambiar el estado.
3. El cambio debe quedar registrado con fecha y usuario.
4. No debe permitir volver a Planeado si ya está Finalizado.
5. Solo supervisor y administrador pueden cambiar estados.

## HU-12 Cancelar Proyecto

> Como administrador, quiero cancelar un proyecto para retirarlo del flujo activo sin perder su información.

**Prioridad:** MEDIUM · **Módulo:** RF3 - Módulo de Proyectos · **Operación:** DELETE (lógico)

**Criterios de aceptación:**

1. Debe pedir confirmación antes de cancelar.
2. El proyecto cancelado no debe aparecer en el flujo activo.
3. Toda la información del proyecto debe conservarse.
4. Debe registrar motivo, fecha y usuario que canceló.
5. Solo el administrador puede cancelar proyectos.

## HU-13 Subir Plano

> Como jefe de planta, quiero subir un plano al sistema para que los operarios trabajen siempre con la versión correcta.

**Prioridad:** HIGH · **Módulo:** RF4 - Módulo de Planos · **Operación:** CREATE

**Criterios de aceptación:**

1. Debe aceptar formatos PDF e imágenes.
2. Debe registrar versión, fecha y responsable del plano.
3. Debe asociar el plano al proyecto correspondiente.
4. Debe mostrar confirmación al cargar exitosamente.
5. Solo jefe de planta y administrador pueden subir planos.

## HU-14 Consultar Planos

> Como operario, quiero consultar los planos de mi proyecto asignado para ejecutar las tareas correctamente.

**Prioridad:** HIGH · **Módulo:** RF4 - Módulo de Planos · **Operación:** READ

**Criterios de aceptación:**

1. Debe mostrar todos los planos del proyecto asignado.
2. Debe indicar la versión y fecha de cada plano.
3. Debe permitir visualizar o descargar el plano.
4. Solo debe mostrar planos del proyecto del operario.
5. La carga del plano no debe tardar más de 5 segundos.

## HU-15 Versionar Plano

> Como jefe de planta, quiero registrar una nueva versión de un plano para reemplazar versiones desactualizadas.

**Prioridad:** HIGH · **Módulo:** RF4 - Módulo de Planos · **Operación:** UPDATE

**Criterios de aceptación:**

1. Debe incrementar automáticamente el número de versión.
2. La versión anterior debe quedar archivada, no eliminada.
3. Debe registrar fecha, responsable y descripción del cambio.
4. Debe mostrar confirmación al guardar la nueva versión.
5. Solo jefe de planta y administrador pueden versionar planos.

## HU-16 Inactivar Versión Plano

> Como supervisor, quiero inactivar una versión obsoleta de un plano para evitar que se use información incorrecta.

**Prioridad:** MEDIUM · **Módulo:** RF4 - Módulo de Planos · **Operación:** DELETE (lógico)

**Criterios de aceptación:**

1. Debe pedir confirmación antes de inactivar.
2. La versión inactivada no debe estar disponible para operarios.
3. El archivo debe conservarse en el historial.
4. Debe registrar quién y cuándo realizó la inactivación.
5. Solo supervisor y administrador pueden inactivar versiones.

## HU-17 Registrar Actividad

> Como supervisor, quiero registrar una actividad y asignarla a un operario para organizar el trabajo de la planta.

**Prioridad:** HIGH · **Módulo:** RF5 - Módulo de Actividades · **Operación:** CREATE

**Criterios de aceptación:**

1. Debe solicitar descripción, tipo, empleado asignado y proyecto.
2. No debe asignar empleados inactivos.
3. La actividad debe crearse en estado 'Pendiente'.
4. Debe mostrar confirmación al guardar.
5. Supervisor y administrador pueden registrar actividades.

## HU-18 Consultar Actividades

> Como jefe de planta, quiero consultar las actividades por empleado para hacer seguimiento del trabajo diario.

**Prioridad:** HIGH · **Módulo:** RF5 - Módulo de Actividades · **Operación:** READ

**Criterios de aceptación:**

1. Debe permitir filtrar por empleado, proyecto y estado.
2. Debe mostrar descripción, responsable y estado de cada actividad.
3. Debe mostrar el porcentaje de avance.
4. La consulta debe estar actualizada en tiempo real.
5. Jefe de planta, supervisor y administrador pueden consultar.

## HU-19 Actualizar Avance Actividad

> Como operario, quiero actualizar el avance de mi actividad para que el supervisor vea el progreso en tiempo real.

**Prioridad:** HIGH · **Módulo:** RF5 - Módulo de Actividades · **Operación:** UPDATE

**Criterios de aceptación:**

1. Debe permitir registrar porcentaje de avance.
2. Debe permitir agregar observaciones al avance.
3. El estado cambia a 'Finalizado' al llegar al 100%.
4. Debe registrar fecha y hora de la actualización.
5. El operario solo puede actualizar sus propias actividades (implementado en SC-04: `requireAvanceTurno`).
6. El operario solo ve sus propias actividades; las de otros operarios no aparecen (SC-03).

## HU-20 Cancelar Actividad

> Como supervisor, quiero cancelar una actividad para eliminarla del flujo de trabajo sin perder el registro.

**Prioridad:** MEDIUM · **Módulo:** RF5 - Módulo de Actividades · **Operación:** DELETE (lógico)

**Criterios de aceptación:**

1. Debe pedir confirmación antes de cancelar.
2. La actividad cancelada no debe aparecer en el flujo activo.
3. El historial de la actividad debe conservarse.
4. Debe registrar motivo, fecha y usuario que canceló.
5. Solo supervisor y administrador pueden cancelar actividades.

## HU-21 Subir Fotografía

> Como operario, quiero subir fotografías del avance de mi actividad para dejar evidencia del trabajo realizado.

**Prioridad:** MEDIUM · **Módulo:** RF6 - Registro Fotográfico · **Operación:** CREATE

**Criterios de aceptación:**

1. Debe aceptar formatos JPG y PNG.
2. Debe asociar la foto a la actividad correspondiente.
3. Debe permitir agregar una descripción a cada foto.
4. Debe mostrar confirmación al cargar exitosamente.
5. El operario solo puede subir fotos de sus propias actividades.

## HU-22 Consultar Fotografías

> Como supervisor, quiero consultar el registro fotográfico por actividad para verificar el avance visualmente.

**Prioridad:** MEDIUM · **Módulo:** RF6 - Registro Fotográfico · **Operación:** READ

**Criterios de aceptación:**

1. Debe mostrar todas las fotos de la actividad seleccionada.
2. Debe mostrar fecha, hora y descripción de cada foto.
3. Debe permitir ampliar la imagen al hacer clic.
4. Las fotos deben cargarse en menos de 5 segundos.
5. Supervisor y administrador pueden ver todas las fotos.

## HU-23 Editar Descripción Foto

> Como operario, quiero editar la descripción de una fotografía para corregir información incorrecta.

**Prioridad:** LOW · **Módulo:** RF6 - Registro Fotográfico · **Operación:** UPDATE

**Criterios de aceptación:**

1. Debe permitir editar solo la descripción, no la imagen.
2. Debe mostrar confirmación al guardar cambios.
3. El cambio debe registrar fecha y usuario.
4. El operario solo puede editar fotos de sus actividades.
5. No debe permitir dejar la descripción vacía.

## HU-24 Eliminar Fotografía

> Como operario, quiero eliminar una fotografía subida por error para mantener el registro limpio.

**Prioridad:** LOW · **Módulo:** RF6 - Registro Fotográfico · **Operación:** DELETE

**Criterios de aceptación:**

1. Debe pedir confirmación antes de eliminar.
2. La foto eliminada no debe poder recuperarse.
3. Debe registrar quién y cuándo eliminó la foto.
4. El operario solo puede eliminar fotos de sus actividades.
5. El administrador puede eliminar cualquier foto.

## HU-25 Registrar Tiempo

> Como operario, quiero registrar mis horas trabajadas en cada proyecto para llevar un control preciso de la producción.

**Prioridad:** HIGH · **Módulo:** RF7 - Control de Tiempos · **Operación:** CREATE

**Criterios de aceptación:**

1. Debe solicitar proyecto, actividad, hora inicio y hora fin.
2. No debe permitir hora fin anterior a hora inicio.
3. Debe calcular automáticamente el tiempo total trabajado.
4. Debe mostrar confirmación al guardar el registro.
5. El operario solo puede registrar sus propios tiempos.

## HU-26 Consultar Tiempos

> Como supervisor, quiero consultar el reporte de tiempos por proyecto para evaluar la productividad del equipo.

**Prioridad:** HIGH · **Módulo:** RF7 - Control de Tiempos · **Operación:** READ

**Criterios de aceptación:**

1. Debe permitir filtrar por proyecto, empleado y rango de fechas.
2. Debe mostrar tiempo total por empleado y por proyecto.
3. Debe permitir exportar el reporte.
4. La información debe estar actualizada al momento de consultar.
5. Supervisor y administrador pueden consultar todos los tiempos.

## HU-27 Corregir Registro Tiempo

> Como administrador, quiero corregir un registro de tiempo incorrecto para garantizar la exactitud de los reportes.

**Prioridad:** MEDIUM · **Módulo:** RF7 - Control de Tiempos · **Operación:** UPDATE

**Criterios de aceptación:**

1. Debe permitir editar hora inicio, hora fin y descripción.
2. Debe recalcular automáticamente el tiempo total al editar.
3. Debe registrar el valor anterior y el nuevo en el historial.
4. Debe mostrar confirmación al guardar la corrección.
5. Solo el administrador puede corregir registros de tiempo.

## HU-28 Anular Registro Tiempo

> Como administrador, quiero anular un registro de tiempo erróneo para evitar que afecte los indicadores del proyecto.

**Prioridad:** MEDIUM · **Módulo:** RF7 - Control de Tiempos · **Operación:** DELETE (lógico)

**Criterios de aceptación:**

1. Debe pedir confirmación antes de anular.
2. El registro anulado no debe sumarse en los reportes.
3. El historial del registro debe conservarse.
4. Debe registrar motivo, fecha y usuario que anuló.
5. Solo el administrador puede anular registros de tiempo.
