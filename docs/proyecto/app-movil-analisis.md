# App móvil de Asteron · Análisis de alcance y diseño

| | |
|---|---|
| **Fecha** | 2 dic 2026 |
| **Autor** | Gabriel Leal (Product Owner), con apoyo de Claude Code |
| **Estado** | Fase 0 cerrada el 2 dic 2026: decisiones (7.1) y diseño de referencia (10). Fase 1 con conexión terminada (11.1); siguen la 1b y la 2 |
| **Alcance** | **Fuera del MVP.** Es una mejora posterior a la entrega SENA |
| **Relacionado** | [`app-movil.md`](app-movil.md) (empaquetado actual con Capacitor) |

## 1. Punto de partida

Hoy la app móvil es **la web empaquetada con Capacitor**: las mismas pantallas, el mismo menú lateral y las mismas tablas. Eso demostró que la app se puede instalar (iOS y Android), pero en el celular se usa mal:

| Problema | Por qué pasa |
|---|---|
| Tablas anchas con desplazamiento horizontal | Están pensadas para monitor (Programación, Maquinaria, Reportes) |
| Menú lateral con 10 módulos | El celular necesita 3 a 5 destinos, no el sistema completo |
| Formularios largos (pedidos, clientes, proyectos) | En la planta nadie va a escribir un pedido de 6 productos con el pulgar |
| Botones pequeños | La planta se trabaja con guantes, con prisa y a veces con poca luz |
| No usa el teléfono | Cámara, notificaciones, vibración y lector de códigos están disponibles y no se aprovechan |

**Conclusión:** no se trata de achicar la web. La app móvil debe ser **otro producto**: pocas tareas, muy bien resueltas, para la gente que **no está sentada frente a un computador**.

## 2. Quién usa la app y en qué situación

| Usuario | Dónde está | Qué necesita en el celular | Tiempo por uso |
|---|---|---|---|
| **Operario** | En su puesto de la planta (corte, doblez, soldadura, lijado, ensamble) | Saber qué le toca hoy, iniciar con sus herramientas, terminar, dejar foto | 10 a 30 segundos, varias veces al día |
| **Coordinador de Planta** | Recorriendo la planta | Ver qué pasa ahora, quién está libre, reprogramar o reasignar sobre la marcha, atender alertas | 1 a 3 minutos |
| **Coordinador de Producción** | Entre oficina y planta | Cumplimiento del día, proyectos en riesgo, ajustar la programación | 1 a 5 minutos |
| **Gerente General** | Fuera de la oficina, reuniones con clientes | El estado de la planta y de los proyectos en una sola mirada | Menos de 1 minuto |
| Jefe de Almacén | Bodega, junto a las máquinas | Estado de un equipo, marcar un mantenimiento como realizado | 1 minuto (fase 2) |
| Comercial, Administrativo, Consultor | Oficina | Su trabajo es de escritorio | **No necesitan la app** |

Condiciones de la planta que afectan el diseño: ruido (no sirven los sonidos), guantes y manos sucias (botones grandes, nada de gestos finos), luz variable (alto contraste, modo oscuro), señal Wi-Fi intermitente en algunas zonas, y el celular puede ser del trabajador (gama media, Android en su mayoría).

## 3. Criterios para elegir los módulos

Cada módulo de la web se calificó de 1 a 3 en cinco criterios:

| Criterio | Pregunta |
|---|---|
| **Frecuencia** | ¿Cuántas veces al día lo usa alguien fuera del escritorio? |
| **Movilidad** | ¿La tarea ocurre donde no hay computador (planta, bodega, calle)? |
| **Urgencia** | ¿Esperar a llegar al computador cuesta tiempo o dinero? |
| **Aprovecha el teléfono** | ¿Usa cámara, notificaciones o lector de códigos? |
| **Cabe en la pantalla** (inverso a la complejidad) | ¿Se resuelve con pocos toques, sin formularios largos ni tablas? |

| Módulo web | Frec. | Movil. | Urg. | Teléfono | Cabe | **Total /15** | Decisión |
|---|---|---|---|---|---|---|---|
| Programación: **mis actividades** (operario) | 3 | 3 | 3 | 2 | 3 | **14** | ✅ Núcleo |
| Programación: **planta de hoy** (coordinación) | 3 | 3 | 3 | 1 | 2 | **12** | ✅ Núcleo |
| **Alertas** (campana) | 3 | 3 | 3 | 3 | 3 | **15** | ✅ Núcleo |
| **Evidencia fotográfica** | 2 | 3 | 2 | 3 | 3 | **13** | ✅ Núcleo |
| **Dashboard** (resumen) | 2 | 2 | 2 | 1 | 2 | **9** | ✅ Versión reducida |
| Proyectos: avance y fases (consulta + cambiar estado) | 2 | 2 | 2 | 1 | 2 | **9** | ✅ Versión reducida |
| Perfil, contraseña, política de datos | 1 | 1 | 1 | 1 | 3 | **7** | ✅ Obligatorio (Ley 1581) |
| Programación: crear / editar actividad | 2 | 2 | 2 | 1 | 1 | **8** | ✅ Formulario corto por pasos |
| Maquinaria: consultar un equipo | 1 | 3 | 2 | 3 (QR) | 2 | **11** | 🔜 Fase 2 |
| Mantenimientos: marcar realizado | 1 | 3 | 2 | 2 | 2 | **10** | 🔜 Fase 2 |
| Corrección de tiempos | 1 | 1 | 1 | 1 | 1 | 5 | 🖥️ Solo web (exige motivo y revisión) |
| Importar programación (Excel) | 1 | 1 | 1 | 1 | 1 | 5 | 🖥️ Solo web |
| Pedidos | 1 | 1 | 1 | 1 | 1 | 5 | 🖥️ Solo web |
| Clientes | 1 | 1 | 1 | 1 | 1 | 5 | 🖥️ Solo web |
| Reportes y exportación | 1 | 1 | 1 | 1 | 1 | 5 | 🖥️ Solo web |
| Usuarios, Administración, Bitácora | 1 | 1 | 1 | 1 | 1 | 5 | 🖥️ Solo web |

La regla que sale de la tabla: **la app hace lo que pasa en la planta y lo que hay que atender ya. Lo administrativo se queda en la web.**

## 4. Alcance por rol

### 4.1 Operario: "Mis actividades"

Tres pestañas: **Hoy · Alertas · Perfil**.

| Función | Qué hace | Endpoint existente |
|---|---|---|
| Ver mis actividades | Las de hoy primero, luego las pendientes de otros días. La que está en curso aparece fija arriba | `GET /programacion?pendientes=1` (ya filtrado por operario, SC-03) |
| Detalle | Proyecto, producto, fase, tiempo estimado, observaciones del coordinador, fotos | Viene en la misma lista |
| **Iniciar** | Botón grande → "¿Qué herramientas vas a usar?" con búsqueda, filtros y selección múltiple | `GET /programacion/:id/equipos`, `PATCH /:id/estado` |
| **En curso** | Cronómetro contra el tiempo estimado; avisa cuando se pasa | `hora_inicio` de la actividad |
| **Completar** | Confirmación + invitación a tomar una foto del trabajo terminado | `PATCH /:id/estado`, `POST /evidencias` |
| Tomar foto | Cámara nativa, en cualquier momento de la actividad | `POST /evidencias` |
| Alertas | "Tu actividad superó el tiempo estimado" | `GET /notificaciones` |
| Perfil | Datos, cambiar contraseña, cerrar sesión, política de datos | `/perfil` |

**Lo que el operario no puede hacer**, igual que en la web: crear, editar, cancelar ni ver las actividades de otros.

### 4.2 Coordinador de Planta y Coordinador de Producción

Cinco pestañas: **Inicio · Planta · Proyectos · Alertas · Perfil**.

| Función | Qué hace | Endpoint existente |
|---|---|---|
| **Inicio** | 4 indicadores (en curso, programadas, completadas hoy, sin operario), alertas críticas y proyectos en riesgo | `GET /dashboard/stats` |
| **Planta hoy** | Actividades del día agrupadas por estado o por operario; filtros rápidos; cambiar de día | `GET /programacion?fecha=` |
| Detalle de una actividad | Ver herramientas, tiempos y fotos; **cancelar**, **devolver a programada**, editar | `PATCH /:id/estado`, `PUT /:id` |
| **Programar actividad** | Formulario en 4 pasos: fecha → proyecto y fase → operario disponible → tiempo y observaciones | `POST /programacion`, `GET /programacion/ocupados` |
| **Reasignar** | Cambiar el operario de una actividad programada (el caso más común en la planta: alguien faltó) | `PUT /programacion/:id` |
| Proyectos | Lista con avance y semáforo de fecha; detalle por fase y por producto; cambiar estado de una fase | `GET /proyectos`, `PATCH /proyectos/:id/fases/:faseId` |
| Alertas | Todas las de sus módulos, con "atender" | `GET /notificaciones`, `POST /:clave/atender` |

### 4.3 Gerente General y Administrador Sistema

Las mismas pantallas del coordinador. **Inicio** es la pantalla principal, porque al gerente le interesa el resumen. Las acciones dependen de los permisos que ya existen (`acciones_modulo`): la app no inventa permisos nuevos.

### 4.4 Roles que no usan la app

Comercial, Administrativo y Consultor ven un mensaje: "Tu trabajo se hace en la versión web" con el enlace. Así no se les muestra una app vacía.

## 5. Flujos principales

### 5.1 El operario en su puesto

```mermaid
flowchart TD
    A[Abre la app] --> B{¿Tiene una actividad en curso?}
    B -- sí --> C[Tarjeta fija arriba con cronómetro]
    B -- no --> D[Lista de hoy: la siguiente programada primero]
    D --> E[Toca Iniciar]
    E --> F[¿Qué herramientas vas a usar?<br/>búsqueda · categoría de la fase · varias]
    F --> G[Confirmar] --> C
    C --> H[Tomar foto opcional]
    C --> I[Completar] --> J[¿Foto del trabajo terminado?]
    J --> K[Lista: siguiente actividad]
```

Meta: **iniciar en 3 toques** (Iniciar → marcar herramienta → Confirmar) y **completar en 2**. Es la misma meta de RNF-12, ahora en el celular.

### 5.2 El coordinador ante una ausencia

```mermaid
flowchart LR
    A[Alerta o aviso verbal:<br/>falta un soldador] --> B[Planta hoy → filtro por operario]
    B --> C[Sus actividades programadas]
    C --> D[Reasignar]
    D --> E[Solo aparecen operarios libres ese día]
    E --> F[Guardar: el nuevo operario la ve en su app]
```

## 6. ¿Empezar de cero? Opciones de tecnología

"Empezar de cero" puede significar rehacer **la interfaz** o rehacer **la tecnología**. Se compararon cuatro caminos:

| Opción | Qué es | A favor | En contra |
|---|---|---|---|
| **A. Capacitor con interfaz móvil nueva** (recomendada) | Mismo proyecto React. Se crea una **interfaz aparte** (`src/movil/`) con su navegación, pantallas y componentes táctiles. Reutiliza servicios `api/`, sesión, permisos y `useFetch` | El equipo ya sabe React; el backend, las reglas y las pruebas no cambian; un solo repositorio; Capacitor ya está instalado y probado en iOS y Android | No se siente 100 % nativo en animaciones complejas (no hace falta para estas pantallas) |
| B. React Native (Expo) | App nueva con componentes nativos | Sensación nativa | Segundo código a mantener; hay que rehacer servicios, sesión y pruebas; curva de aprendizaje |
| C. Flutter | App nueva en Dart | Muy buen rendimiento | Lenguaje nuevo para el equipo; nada se reutiliza |
| D. PWA (web instalable) | La web adaptada, sin tienda | Lo más barato | En iPhone las notificaciones y la cámara son limitadas; no resuelve el diseño |

**Recomendación: opción A.** Se empieza de cero **la experiencia** (navegación, pantallas, componentes) pero no la base técnica, que ya está probada y cubierta por pruebas. Cuando la app corre dentro de Capacitor (`Capacitor.isNativePlatform()`), carga la interfaz móvil; en el navegador sigue la web de siempre.

```mermaid
flowchart TB
    subgraph frontend["frontend/src"]
        API["api/*.service.js<br/>(se reutiliza)"]
        AUTH["utils/auth.js · permisos · useFetch<br/>(se reutiliza)"]
        WEB["pages/ · components/<br/>interfaz web (sin cambios)"]
        MOV["movil/<br/>pantallas, pestañas, componentes táctiles (nuevo)"]
    end
    WEB --> API
    MOV --> API
    WEB --> AUTH
    MOV --> AUTH
    API --> BACK["Backend Express<br/>mismas reglas y permisos"]
```

### 6.1 Funciones nativas (plugins de Capacitor)

| Plugin | Para qué | Fase |
|---|---|---|
| `@capacitor/camera` | Foto de evidencia desde la cámara | 1 |
| `@capacitor/preferences` | Guardar la sesión fuera de `localStorage` (que el sistema puede borrar) | 1 |
| `@capacitor/network` | Saber si hay señal: aviso "Sin conexión" y envío de la cola al volver | 1 |
| `@capacitor/app` | Botón "atrás" de Android y refrescar al volver a la app | 1 |
| `@capacitor/haptics` | Vibración al iniciar o completar (en la planta no se oye un sonido) | 1 |
| `@capacitor/status-bar`, `@capacitor/splash-screen` | Barra de estado y pantalla de inicio con la marca | 1 |
| `@capacitor/push-notifications` | Avisar sin abrir la app ("te asignaron una actividad") | 2 |
| Lector de códigos QR | Escanear la etiqueta de una máquina para elegirla al iniciar o ver su ficha | 2 |

## 7. Qué necesita el backend

**Para la fase 1 no hace falta ningún endpoint nuevo.** Todo lo de la sección 4 ya existe y ya respeta los permisos (incluido SC-03). Lo que sí falta:

| Necesidad | Por qué | Fase |
|---|---|---|
| **Backend publicado con HTTPS** | Hoy la app solo funciona en la misma red del computador. Sin servidor público no se puede repartir. Además, con HTTPS se quitan los permisos de `http` de iOS y Android | **Bloqueante** |
| Tabla `dispositivos` (usuario, token del dispositivo, plataforma) y envío con Firebase Cloud Messaging | Notificaciones push | 2 |
| Etiqueta QR por máquina (con `maquinaria.codigo`, que ya existe) | Lector de códigos | 2 |

### 7.1 Decisiones tomadas (2 dic 2026)

| # | Pregunta | Decisión | Consecuencia |
|---|---|---|---|
| 1 | ¿El operario reporta avance parcial? | **Sí, solo en sus actividades en curso** | `PATCH /programacion/:id/avance` se abre al operario asignado con la misma regla de `requireEstadoTurno`. Cumple HU-19 completa |
| 2 | ¿Qué pasa sin señal? | **La app guarda la acción y la envía al volver la señal** | Cambia la regla "la hora la pone el servidor". Ver 7.2 |
| 3 | ¿Cuánto dura la sesión? | **8 horas (un turno) y la app recuerda el correo** | Sin cambios en el backend |
| 4 | ¿Celular de la empresa o personal? | **Aún no se sabe** | Se diseña para ambos casos; se confirma con Macromet antes de repartir la app. Si es personal, se informa al trabajador qué datos usa la app (Ley 1581) |

### 7.2 Trabajo sin conexión: qué implica

Hoy el servidor pone la hora de inicio y fin para que nadie la altere. Con la decisión 2, una acción hecha sin señal se envía después, y la hora que importa es **la del momento en que el operario tocó el botón**, no la de llegada. Reglas para que siga siendo confiable (**aprobadas el 2 dic 2026**, incluido el límite de 12 horas):

| Tema | Propuesta |
|---|---|
| **Qué se puede hacer sin señal** | Iniciar, completar, reportar avance y tomar fotos de **sus** actividades. Programar, reasignar y cancelar (coordinación) siguen exigiendo conexión |
| **Hora** | La app envía `hora_dispositivo` y marca la acción como `sin_conexion`. El servidor la acepta solo si: no está en el futuro, no tiene más de **12 horas**, no es anterior a la fecha programada, y la de fin es posterior a la de inicio. Si no cumple, usa la hora de llegada y lo deja anotado |
| **Trazabilidad** | Cada actividad registrada así queda marcada (columna o tabla de auditoría, como `correcciones_tiempo`). La coordinación la ve con un ícono "Registrada sin conexión" |
| **Herramientas** | Sin señal no se sabe si otro operario tomó la misma herramienta. Al sincronizar, si está ocupada, el servidor responde 409 y la app le pide al operario elegir otra; la hora de inicio se conserva |
| **Orden** | La cola del celular se envía en orden (iniciar antes de completar). Si una acción falla, las siguientes de esa actividad esperan |
| **Fotos** | Se guardan en el celular y se suben al volver la señal (hasta 5 MB cada una) |
| **Lo que ve el operario** | Aviso "Sin conexión · 2 acciones por enviar", y en cada actividad afectada un indicador "Pendiente de enviar" que desaparece al sincronizar |
| **Cerrar sesión** | Si hay acciones sin enviar, la app avisa antes de cerrar sesión para no perderlas |

**Esto es un cambio de regla de negocio** (como SC-01 a SC-03): necesita su propio análisis en `docs/cambios/`, cambios en `updateEstado` y en el esquema, y pruebas. Por eso queda como una fase aparte (1b), después de que el flujo con conexión funcione.

## 8. Plan por fases

| Fase | Contenido | Estimado |
|---|---|---|
| **0. Diseño** | Sistema de diseño móvil y pantallas en Google Stitch (sección 9); validación con un operario y un coordinador de Macromet | 1 semana |
| **1. Operario** | Interfaz móvil base (pestañas, sesión, política de datos), Mis actividades, iniciar, en curso, avance parcial (decisión 1), completar, foto, alertas, perfil. Con conexión | 2 semanas |
| **1b. Sin conexión** | Cola de acciones en el celular, hora del dispositivo validada en el servidor, marca "Registrada sin conexión", conflictos de herramientas (sección 7.2) | 1 a 2 semanas |
| **2. Coordinación** | Inicio, Planta hoy, detalle, reasignar, programar en 4 pasos, proyectos | 2 semanas |
| **3. Nativo** | Push, lector QR, maquinaria y mantenimientos | 2 semanas |
| Requisito transversal | Despliegue del backend con HTTPS (Fase 2 de [despliegue](../../README.md)) | Antes de repartir la app |

Cada fase sigue el flujo del equipo: rama `gabriel/<tema>` → PR a `develop` → CI → PR a `main`, con pruebas de componentes (Testing Library) para cada pantalla nueva.

## 9. Diseño visual con Google Stitch

[Google Stitch](https://stitch.withgoogle.com) genera pantallas de app a partir de una descripción en texto (y opcionalmente una imagen de referencia), y permite exportarlas a Figma o a HTML/CSS. Las descripciones están **en inglés** porque Stitch responde mejor así; **los textos de la interfaz van en español**, como los verá el usuario.

### 9.1 Cómo usarlo

1. Entra a stitch.withgoogle.com con una cuenta de Google y elige **App** (móvil), no Web.
2. Pega primero el **prompt base (9.2)** junto con el de la primera pantalla. Así Stitch fija el estilo.
3. Genera **una pantalla por prompt** dentro del mismo proyecto. Si una sale bien, úsala como referencia para las demás ("keep the same style as the previous screen").
4. Pide ajustes pequeños, uno a la vez ("make the Start button taller", "use the dark theme"). Los cambios grandes en un solo mensaje suelen romper el diseño.
5. Exporta a Figma o descarga las imágenes y guárdalas en `docs/proyecto/img/movil/` para la validación con Macromet.

### 9.2 Prompt base (estilo de toda la app)

```text
Design system for "Asteron", a mobile app (Android and iOS, 390x844) used inside a metal-fabrication
plant in Colombia that builds point-of-purchase displays. Users are plant operators wearing gloves,
in noisy areas with variable light, and plant coordinators walking the floor. All UI text in Spanish.

Visual style: clean industrial, calm and highly legible, not playful. Brand primary indigo #4F46E5,
accent cyan #06B6D4, success #10B981, warning #F59E0B, error #F43F5E. Neutral surfaces: light theme
#F8FAFC background with white cards; also provide a dark theme (#0B1020 background, #151B2E cards).
Font: Geist (fallback Inter) for text, Geist Mono for codes, times and numbers.
Rounded cards (13px radius), subtle 1px borders, very soft shadows.

Usability rules: minimum touch target 56px for primary actions and 48px for everything else;
one primary action per screen, placed at the bottom within thumb reach; body text 16px minimum;
high contrast (WCAG AA); status always shown with color + icon + word, never color alone.
Activity status colors: Programada = slate, En curso = indigo, Completada = green, Cancelada = gray.
Bottom tab bar navigation with icons and labels. No hamburger menu, no data tables.
```

### 9.3 Pantallas del operario

**1. Inicio de sesión**

```text
Login screen for Asteron. Asteron logo mark (geometric indigo "A") and wordmark centered in the upper third,
subtitle "Gestión de producción · Macromet". Fields: "Correo corporativo" and "Contraseña" with show/hide
icon, large fields (56px). Checkbox "Recordar mi correo". Full-width primary button "Iniciar sesión"
at the bottom area. Text link "¿Olvidaste tu contraseña?". Small footer "Política de tratamiento de datos".
```

**2. Mis actividades (pantalla principal del operario)**

```text
Home screen for a plant operator. Header: greeting "Hola, Carlos" and date "Miércoles 2 dic".
Pinned at top, a highlighted indigo card "EN CURSO": "Soldadura MIG · Exhibidor de bebidas 3 niveles",
live timer "01:24:10" in mono font, progress bar against estimated time "Estimado 2 h", tools used as chips
"Soldadora MIG 02", "Pulidora 05", and a large button "Completar".
Below, section "Programadas para hoy (2)" with cards: phase name in bold ("Corte", "Ensamble final"),
project and product ("Góndola refrigerada · Módulo base"), estimated time "1 h 30 min", status chip
"Programada", and a large outline button "Iniciar" on each card.
Section "Pendientes de otros días (1)" collapsed. Pull-to-refresh hint.
In the in-progress card, add a small slider or stepper "Avance 60 %" the operator can adjust.
Bottom tab bar: "Hoy" (active), "Alertas" (badge 1), "Perfil".
```

**2b. Sin conexión (mismas pantallas, estado sin señal)**

```text
Same operator home screen, offline state. A sticky amber banner under the header with a wifi-off icon:
"Sin conexión · 2 acciones por enviar" and a small text button "Ver". The in-progress card shows a small
clock-upload chip "Pendiente de enviar" next to the status. A completed card shows the same chip.
Buttons remain enabled (actions are queued). Also design a bottom sheet "Acciones por enviar" listing
"Iniciar Corte · 07:02", "Foto · Corte · 07:40" each with a status "En espera", and a note
"Se enviarán automáticamente cuando vuelva la señal". Show a second variant after reconnecting:
a green toast "2 acciones enviadas". Show a conflict variant: red card "La Tronzadora 01 ya estaba en uso.
Elige otra herramienta" with button "Elegir herramienta".
```

**3. ¿Qué herramientas vas a usar? (al iniciar)**

```text
Bottom sheet over the operator home screen, 85% height, title "¿Qué herramientas vas a usar?",
subtitle "Corte · Exhibidor de bebidas 3 niveles". Info banner: "Elige al menos una de Maquinaria pesada".
Search field "Buscar por nombre, código o ubicación". Horizontal filter chips: "Maquinaria pesada" (selected),
"Equipo MIG", "Herramienta eléctrica", "Todas". List of large selectable rows with checkbox on the right:
"Tronzadora 01 · MP-001 · Bodega A" (checked), "Cizalla 02 · MP-004 · Nave 2", "Dobladora 01 · MP-007"
(disabled, gray, reason "En uso en otra actividad"). Toggle at the end "Mostrar también las no disponibles".
Sticky bottom button "Iniciar actividad (1)".
```

**4. Completar y evidencia**

```text
Confirmation screen after tapping "Completar" on an activity. Large success-green check icon,
title "¿Terminaste el Corte?", summary card: project, product, start 07:02, now 09:15,
real time "2 h 13 min" vs estimated "2 h" with a small warning tag "+13 min".
Section "Evidencia del trabajo" with a large dashed camera tile "Tomar foto" and a smaller "Elegir de la galería",
thumbnails of 1 photo already taken with remove icon. Optional text field "Observación (opcional)".
Bottom: primary button "Completar actividad", secondary text button "Volver".
```

**5. Alertas**

```text
Alerts screen with a list grouped by severity. Red card "Tu actividad superó el tiempo estimado:
Soldadura MIG · Exhibidor de bebidas · +25 min" with button "Ver actividad". Amber card
"Tienes 1 actividad pendiente de ayer". Each card has an icon, title, one-line detail, relative time
"hace 10 min" and a "Marcar como atendida" action. Empty state illustration with text
"Todo en orden. No tienes alertas". Bottom tab bar with "Alertas" active.
```

**6. Perfil**

```text
Profile screen: avatar with initials "CR", name "Carlos Ruiz", role chip "Operario", employee code "EMP-014" in mono.
List rows with chevrons: "Cambiar contraseña", "Política de tratamiento de datos", "Tema: Claro / Oscuro / Sistema",
"Acerca de Asteron · versión 1.0". Destructive full-width button at the bottom "Cerrar sesión".
```

### 9.4 Pantallas de la coordinación

**7. Inicio (resumen del día)**

```text
Home dashboard for a plant coordinator. Header "Planta hoy · Miércoles 2 dic" with a date picker icon.
2x2 grid of KPI tiles with big mono numbers: "En curso 6", "Programadas 9", "Completadas 4",
"Sin operario 1" (red tile). Section "Requiere atención" with 3 alert rows (red: "Turno sin operario: Corte ·
Góndola refrigerada"; amber: "Soldadura MIG lleva +40 min"; amber: "Proyecto Vitrina panadería vence en 2 días")
each with a chevron. Section "Proyectos en riesgo" with 2 compact cards: name, client, progress bar 62%,
due date chip. Bottom tab bar: "Inicio" (active), "Planta", "Proyectos", "Alertas", "Perfil".
```

**8. Planta (programación del día)**

```text
Plant schedule screen for a coordinator. Top: day selector with arrows and "Hoy" pill, segmented control
"Por estado | Por operario". Filter chips: "Todas", "En curso", "Programadas", "Completadas".
List grouped by operator: section header with avatar and name "Andrés Gómez · 3 actividades", then compact
activity cards with phase, project, time range "07:00 – 09:00", tools chips and status chip with icon.
One card in red outline "Sin operario asignado" with a button "Asignar". Floating action button "+ Programar"
at bottom right above the tab bar. Bottom tab bar with "Planta" active.
```

**9. Detalle de actividad (coordinación)**

```text
Activity detail screen for a coordinator. Title "Doblez y conformado", subtitle "Exhibidor de bebidas 3 niveles ·
Módulo superior". Status chip "Programada". Info rows with icons: Operario "Andrés Gómez" with "Cambiar" link,
Fecha "Mié 2 dic", Tiempo estimado "1 h 30 min", Herramientas "Las elige el operario al iniciar",
Observaciones text. Section "Fotos" with a horizontal thumbnail strip. Bottom action area: primary button
"Reasignar operario", secondary buttons "Editar" and "Cancelar actividad" (destructive, red text),
with a confirmation dialog style shown for cancel.
```

**10. Programar actividad (formulario por pasos)**

```text
Create-activity flow in 4 steps with a top progress indicator "Paso 2 de 4". Step title "¿Qué fase?".
Searchable list of project phases grouped by project: project header "Góndola refrigerada · Pedido OP-118",
rows "Corte · Módulo base", "Corte · Puerta vidrio" (each with product label), completed phases disabled
with a check and "Completada". Selected row highlighted in indigo. Bottom buttons: "Atrás" (text) and
"Siguiente" (primary). Also show small previews of the other steps: Step 1 date picker "¿Para qué día?",
Step 3 "¿Quién la hace?" showing only available operators with "Disponible" chips (busy ones hidden),
Step 4 "Tiempo estimado" stepper in 15-minute increments and "Observaciones", final button "Programar".
```

**11. Proyectos**

```text
Projects list for a coordinator: search field, filter chips "Todos", "En riesgo", "Vencidos".
Cards with project name, client, priority chip (Alta red, Media amber, Baja slate), progress bar with percentage,
due date "Entrega 15 dic". Tapping opens project detail: header with overall progress ring 62%,
"Resumen por fase" horizontal bars (Corte 3/3, Soldadura 1/3, Pintura 0/3), and an accordion per product
showing its phases as a vertical stepper with status icons; each phase row has a status menu
"Pendiente / En curso / Completada".
```

### 9.5 Revisión del diseño antes de programarlo

Con las pantallas generadas, revisar con un operario y un coordinador de Macromet:

- ¿Se entiende qué hacer en menos de 5 segundos, sin explicación?
- ¿Se puede iniciar una actividad con guantes (botones de 56 px)?
- ¿Se lee al sol y en una zona oscura (tema claro y oscuro)?
- ¿Falta algo que hoy hacen en papel o por WhatsApp?

Lo que resulte de esa revisión se anota en este documento antes de empezar la fase 1.

## 10. Diseño de referencia (fase 0b, 2 dic 2026)

Google Stitch generó 13 pantallas (`docs/proyecto/img/movil/`). El diseño es una **referencia de estructura y de experiencia**: qué hay en cada pantalla, dónde va cada acción y cómo se ven los estados. **La identidad visual es la de Asteron en la web**, así que al programar se usan los mismos tokens del frontend (`tailwind.config.js` e `index.css`) y no los valores que trae Stitch.

### 10.1 Identidad visual: de Stitch a Asteron

| Elemento | Stitch | Se usa en la app (igual que la web) |
|---|---|---|
| Color principal | Índigo parecido | `primary` **#4F46E5** (hover #4138BC) y la sombra `shadow-btn` de los botones principales |
| Colores de estado | Rojo carmesí oscuro en botones | `error` #F43F5E, `warning` #F59E0B, `success` #10B981, `secondary` #06B6D4 (barra de tiempo). El rojo solo para acciones destructivas |
| Fondos y bordes | Grises propios | Variables `--bg`, `--surface`, `--surface-2`, `--border`, `--text`, `--muted`, `--faint` |
| Modo oscuro | No lo generó | El mismo de la web: clase `.dark` y `DarkModeContext`, sin colores nuevos |
| Tipografía | Sans genérica, mono en horas | **Geist** para textos y **Geist Mono** para horas, códigos (EMP-014, MP-001) y números grandes |
| Etiquetas pequeñas | Texto normal | El estilo de la web: Geist Mono, mayúsculas, 9,5 a 11 px, `tracking` amplio (como en los indicadores del Dashboard) |
| Bordes redondeados | 12 a 16 px | `rounded-card` 13 px, `rounded-control` 10 px, `rounded-badge` 7 px |
| Sombras | Suaves | `shadow-card` / `shadow-card-dk` |
| Íconos | Material | **lucide-react**, la misma librería de la web |
| Logo | "A" índigo | Las variantes de `docs/marca/variantes/` (ícono de app y lockup claro/oscuro) |

Lo único **propio del celular**: botones principales de 56 px de alto (`h-14`), texto base de 16 px, pestañas abajo con área segura (`env(safe-area-inset-bottom)`) y hojas que suben desde abajo en vez de modales centrados.

### 10.2 Ajustes que se hacen al programar (el diseño no se vuelve a generar)

| # | Pantalla | Ajuste |
|---|---|---|
| 1 | Hoy, Sin conexión, Reconectado | **Control de avance**: Stitch dejó un recuadro vacío. Se programa un deslizador accesible (`input type="range"`, pasos de 10 %, sin llegar a 100: el 100 % es "Completar", igual que en la web) con el botón "Guardar avance" |
| 2 | Hoy | Agregar **"Tomar foto"** en la tarjeta en curso; quitar el texto fijo "Desliza para actualizar" (el gesto se mantiene) |
| 3 | Completar y evidencia | Stitch no la generó: se programa con el estilo de las demás y el contenido del prompt 4 (resumen de tiempos, foto opcional, "Completar actividad") |
| 4 | Reconectado | El conflicto de herramienta se muestra **dentro de la tarjeta de la actividad** ("No se pudo iniciar" + "Elegir herramienta" + "Se conservará la hora de inicio"), no como tarjeta aparte |
| 5 | Planta | Sin horarios "07:00 – 09:00" (no existen): programadas muestran el tiempo estimado; en curso, "Inició 07:02"; completadas, la hora real de inicio y fin |
| 6 | Planta | Las programadas **no muestran herramientas**: "La elige el operario" (SC-01). El botón "Asignar" va en `primary`, no en rojo |
| 7 | Alertas | "Ver actividad" en `primary`, no en rojo. Solo se muestran alertas que el sistema realmente genera (ver 10.3) |
| 8 | Detalle de proyecto | Agregar la sección "Fases del proyecto" (Diseño y Compra de materiales, que no son por producto), el estado **Bloqueada**, y que "Completada" no se corte. Las fases que se mueven con actividades se recalculan solas (`recomputeFase`) |
| 9 | Varias | Usar solo fases reales: Corte, Doblez y conformado, Soldadura MIG, Lijado y preparación, Pintura y acabados, Ensamble final, Control de calidad, Despacho ("Doblez CNC", "Pulido" y "Despiece" no existen) |
| 10 | Todas | Datos de ejemplo con nombres ficticios: las marcas reales que Stitch puso en el diseño (Bavaria, Colsubsidio, La 14) quedan solo en las capturas de referencia; no se usan en la app, las pruebas ni los demás documentos |
| 11 | Nueva | Pantalla "Tu trabajo se hace en la versión web" para los roles sin app (sección 4.4) |
| 12 | Todas | Tema oscuro con las variables de la web |

### 10.3 Decisión tomada: alerta "pendiente de ayer"

La pantalla Alertas del diseño muestra "Tienes 1 actividad pendiente de ayer", una alerta que el sistema no genera. **Se quita del diseño (2 dic 2026):** la sección "Pendientes de otros días" de la pantalla Hoy ya cumple esa función. La pantalla Alertas muestra solo las alertas reales de `GET /notificaciones`.

## 11. Plan técnico de la fase 1 (aprobado el 2 dic 2026)

Fase 1 = operario con conexión. Tres entregas, cada una con su rama, pruebas, documentación y PR a `develop` → `main`:

| Entrega | Rama | Contenido | Pruebas |
|---|---|---|---|
| **1. Avance del operario (SC-04)** | `gabriel/avance-operario` | Backend: `PATCH /programacion/:id/avance` permitido al operario asignado, solo en sus actividades en curso (misma idea de `requireEstadoTurno`). Análisis en `docs/cambios/` | Unitarias y de API (Vitest + Supertest) |
| **2. Base móvil** | `gabriel/movil-base` | `frontend/src/movil/`: detección de app nativa y `rutaInicio`, rutas `/m/*`, `LayoutMovil` (pestañas, aviso sin conexión, política de datos), inicio de sesión que recuerda el correo, Perfil, Alertas, pantalla "versión web" | Componentes (Testing Library) |
| **3. Hoy del operario** | `gabriel/movil-hoy` | Pantalla Hoy (en curso fija con cronómetro, programadas de hoy, pendientes de otros días), hoja de herramientas (reutiliza la lógica de `IniciarActividadModal`), control de avance, Completar y evidencia, foto con la cámara (`<input type="file">` del sistema, sin plugin) | Componentes (Testing Library) y una E2E del flujo iniciar → completar |

### 11.1 Estado de las entregas

| Entrega | Estado | Jira |
|---|---|---|
| Épica de la app móvil | En curso | [SCRUM-42](https://asteron-macromet.atlassian.net/browse/SCRUM-42) |
| 0. Análisis y diseño | ✅ | [SCRUM-43](https://asteron-macromet.atlassian.net/browse/SCRUM-43) |
| 1. Avance del operario (SC-04) | ✅ En `main` (PR #63/#64) | [SCRUM-41](https://asteron-macromet.atlassian.net/browse/SCRUM-41) |
| 2. Base móvil | ✅ `frontend/src/movil/`: `plataforma.js` (detección, `rutaInicio`, `rutaLogin`, recordar correo), `estilos.js` (clases con los tokens de la web y botones de 56 px), `LoginMovil`, `LayoutMovil` (pestañas, aviso sin conexión, política de datos, pantalla "versión web"), `AlertasMovil`, `PerfilMovil` (contraseña, tema oscuro, cerrar sesión), `HojaInferior`. Rutas `/m/login` y `/m/*` (PR #65/#66) | [SCRUM-44](https://asteron-macromet.atlassian.net/browse/SCRUM-44) |
| 3. Hoy del operario | ✅ `HoyOperario` (en curso fija con cronómetro, herramientas y avance; programadas de hoy; pendientes de otros días plegadas), `SelectorHerramientas` (misma lógica que la web: `useSeleccionHerramientas`), `CompletarActividad` (resumen de tiempos y hasta 3 fotos), foto durante la actividad. **Interfaz móvil activada** en la app nativa | [SCRUM-45](https://asteron-macromet.atlassian.net/browse/SCRUM-45) |
| 1b. Sin conexión ([SC-05](../cambios/sin-conexion.md)) | En curso: servidor (entrega 1) y cola en la app (entrega 2) hechos; falta la marca en la web y la prueba en el iPhone | [SCRUM-46](https://asteron-macromet.atlassian.net/browse/SCRUM-46) |
| 2. Coordinación | Por hacer | [SCRUM-47](https://asteron-macromet.atlassian.net/browse/SCRUM-47) |

**La interfaz móvil está activa** (`INTERFAZ_MOVIL_ACTIVA = true` en `plataforma.js`): dentro de la app nativa, el operario entra a `/m` y los demás roles siguen viendo la web. Si una versión sale con un problema, ponerlo en `false` devuelve a todos a la web. En el navegador se prueba en `http://localhost:5173/m/login`.

**Prueba en un iPhone real (2 dic 2026):** se corrigieron la cámara, el gesto de regresar, "bajar para actualizar" y la barra de pestañas que se movía (detalle en [`app-movil.md`](app-movil.md), sección 3.5).

Diferencias con el diseño de referencia, decididas al programar: el avance va de 0 a 90 % (el 100 % es completar); además de "bajar para actualizar", la lista se recarga cada minuto y al volver a la app; completar no lleva "Observación" (el API no la guarda al completar) sino una descripción opcional de las fotos.

Reglas que se mantienen: la web no cambia; el backend no pierde ninguna validación; los umbrales de cobertura no bajan; cada entrega actualiza `docs/`, `CLAUDE.md` y la guía de estudio.
