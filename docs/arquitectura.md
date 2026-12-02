# Arquitectura de Asteron

> Actualizado el 1 dic 2026 (cierre de T6). Reemplaza el diagrama de la Propuesta Técnica ([`proyecto/propuesta-tecnica.md`](proyecto/propuesta-tecnica.md)), que todavía muestra un frontend en HTML/JavaScript Vanilla.

## 1. Vista general

```mermaid
flowchart LR
    subgraph Clientes
        WEB["Navegador<br/>React 18 + Vite + Tailwind"]
        MOVIL["App iOS / Android<br/>(Capacitor, mismo build de React)"]
    end

    subgraph Servidor["Servidor (Docker Compose)"]
        CADDY["Caddy<br/>HTTPS Let's Encrypt · cabeceras de seguridad"]
        NGINX["frontend<br/>nginx sirve dist/"]

        subgraph API["backend · Node 22 + Express"]
            direction TB
            MW["helmet · CORS · límites de intentos<br/>verifyToken (JWT)"]
            RBAC["requireModulo / requireAccion<br/>requireAdmin"]
            RUTAS["routes/ (14 archivos)"]
            CTRL["controllers/ (15 archivos)"]
            UTILS["utils/<br/>errores · bitácora · fechas<br/>evidencias · exportarReporte"]
            MW --> RBAC --> RUTAS --> CTRL --> UTILS
        end

        DB[("MySQL 8<br/>InnoDB · utf8mb4")]
        FOTOS[["uploads/evidencias<br/>(disco)"]]
        RESP["respaldo<br/>mysqldump diario"]
    end

    SMTP["Servidor de correo<br/>(Nodemailer)"]
    DOCS["Swagger UI<br/>/api/docs"]

    WEB -- "HTTPS" --> CADDY
    MOVIL -- "HTTPS /api" --> CADDY
    CADDY -- "/api/*" --> MW
    CADDY -- "resto" --> NGINX
    CTRL -- "mysql2/promise<br/>consultas parametrizadas" --> DB
    UTILS -- "fotos validadas por bytes" --> FOTOS
    CTRL -- "recuperar contraseña" --> SMTP
    API -.-> DOCS
    RESP -. "respaldos/*.sql.gz<br/>fotos_*.tar.gz" .-> DB
    RESP -.-> FOTOS
```

En desarrollo no hay Caddy: el frontend corre en `http://localhost:5173` (Vite) y llama al backend en `http://localhost:3000/api`. En producción el único servicio que publica puertos es Caddy, y la web y la API comparten un solo dominio (`VITE_API_URL=/api`).

## 2. Recorrido de una petición

Por ejemplo, un operario inicia su actividad eligiendo el equipo (`PATCH /api/programacion/:id/estado` con `{ estado: 'en_proceso', id_maquina }`):

```mermaid
sequenceDiagram
    autonumber
    participant U as React (Programacion.jsx)
    participant A as axios.js
    participant E as Express
    participant C as programacion.controller
    participant M as MySQL

    U->>A: iniciar actividad
    A->>E: PATCH con Authorization: Bearer (token JWT)
    E->>E: verifyToken (401 si el token no sirve)
    E->>E: requireEstadoTurno (403 si no es coordinación ni el operario de la actividad)
    E->>C: updateEstado
    C->>M: UPDATE ... hora_inicio = ? (hora tomada de Node, zona America/Bogota)
    C->>M: recalcula el avance de la fase
    C-->>A: 200 JSON
    Note over C,A: Si algo falla, responderError() decide el código.<br/>Un error desconocido es un 500 genérico con X-Error-Ref, sin SQL.
    A-->>U: refresh() de useFetch
```

## 3. Capas del backend y responsabilidad de cada una

| Capa | Carpeta | Responsabilidad | No hace |
|---|---|---|---|
| Entrada | `src/app.js`, `middlewares/` | Seguridad de transporte (helmet, CORS), límite de intentos, autenticación JWT y permisos por módulo y acción | Lógica de negocio |
| Rutas | `src/routes/` | Mapea verbo + URL al controlador y declara qué permiso exige cada ruta | Consultas a la BD |
| Controladores | `src/controllers/` | Reglas de negocio de Macromet: no fechar hacia atrás, disponibilidad de operario y máquina, estado derivado del proyecto, fases por ítem | Formato de errores (lo delega a `utils/errores.js`) |
| Utilidades | `src/utils/` | Piezas compartidas: errores, bitácora, fechas locales, fotos, Excel/PDF, importación | — |
| Datos | `src/config/db.js` | Pool `mysql2/promise`; todas las consultas son parametrizadas (`?`) | — |

## 4. Responsabilidad de este backend (4.° backend del programa)

Los backends anteriores del programa (Spring Boot y FastAPI en el curso ADSO, y una primera API Node desplegada en Railway, según la hoja *Hitos del proyecto*) eran **CRUD de entidades**. Este backend es el único que **atiende a la operación real de Macromet** y tiene responsabilidades que los anteriores no tenían:

1. **Reglas de planta:** un operario o una máquina no se asignan dos veces el mismo día. Una fase que no requiere turno no se programa. Las fechas no se registran hacia atrás.
2. **Tiempos reales:** el servidor marca inicio y fin y calcula las horas. Si hay que corregirlas, la corrección exige un motivo y queda registrada.
3. **Permisos por acción y no solo por pantalla:** RBAC en el servidor con `acciones_modulo`, el mismo dato que usa el frontend. También por **datos**: el operario solo recibe sus propias actividades (`veTodaLaPlanta`, SC-03).
4. **Trazabilidad:** bitácora de auditoría y evidencia fotográfica ligada a proyecto, fase y actividad.
5. **Listo para producción:** HTTPS, respaldos, `/api/health`, límites de intentos, Ley 1581 y la API documentada con OpenAPI (`/api/docs`, verificada contra las rutas reales con `pnpm verificar-openapi`).

La comparación con los backends anteriores y lo que aprendimos de cada uno está en [`deuda-tecnica.md`](deuda-tecnica.md#3-reflexión-comparativa-de-los-backends).

## 5. Modelo de datos (núcleo)

```mermaid
erDiagram
    clientes ||--o{ direcciones_cliente : tiene
    clientes ||--o{ pedidos : hace
    pedidos ||--|{ detalle_pedido : contiene
    detalle_pedido ||--|{ puntos_entrega_detalle : "se entrega en"
    pedidos ||--o| proyectos : origina
    proyectos ||--|{ fases_proyecto : "se divide en"
    detalle_pedido ||--o{ fases_proyecto : "fases por ítem"
    fases_proyecto ||--o{ programacion_planta : "se trabaja en"
    usuarios ||--o{ programacion_planta : "operario"
    maquinaria ||--o{ programacion_planta : "equipo"
    maquinaria ||--o{ mantenimientos : recibe
    roles ||--o{ usuarios : asigna
    proyectos ||--o{ evidencias_fotograficas : documenta
```

El esquema completo está en `Data Base/asteron_v2.sql`. Las decisiones de diseño (por qué `proyectos` no tiene columna `estado`, fases por ítem, 1FN de direcciones y puntos de entrega) están en `CLAUDE.md` → *Key design decisions*.

## 6. Integración continua

```mermaid
flowchart LR
    PR["Pull Request a develop / main"] --> GA["GitHub Actions<br/>.github/workflows/tests.yml"]
    GA --> B["Backend: vitest + supertest<br/>umbral de cobertura 78 %"]
    GA --> F["Frontend: vitest + Testing Library<br/>umbral 7 %"]
    GA --> EV["Evidencia individual<br/>commits de pruebas por autor"]
    B & F & EV --> OK{"¿todo verde<br/>+ 1 aprobación?"}
    OK -- sí --> M["Merge commit"]
```
