// Entorno del E2E, compartido por playwright.config.js, global-setup.js y los tests.
// El backend del E2E corre SIEMPRE contra la BD de pruebas desechable de la
// semana 6 (servicio mysql-test de docker-compose.yml, puerto 3308), nunca
// contra la BD de desarrollo del puerto 3306.

// Puertos propios del E2E: distintos a los de desarrollo (3000 y 5173), para que
// un `pnpm dev` abierto no se reutilice por error con la BD de desarrollo detrás.
export const FRONT_PORT = Number(process.env.FRONT_PORT ?? 5174);
export const API_PORT = Number(process.env.E2E_API_PORT ?? 3001);

export const FRONT_URL = `http://localhost:${FRONT_PORT}`;
export const API_URL = `http://localhost:${API_PORT}/api`;

// Variables con las que arranca el backend (y el seed): sobrescriben backend/.env.
export const BACKEND_ENV = {
  PORT: String(API_PORT),
  DB_HOST: '127.0.0.1',
  DB_PORT: '3308',
  DB_USER: 'root',
  DB_PASSWORD: 'asteron_test',
  DB_NAME: 'asteron',
  JWT_SECRET: 'secreto-de-pruebas-e2e',
  JWT_EXPIRES_IN: '8h',
  // CORS: el backend solo acepta peticiones del origen del frontend
  FRONTEND_URL: FRONT_URL,
};

// Usuarios que crea el seed (backend/scripts/seed.js).
export const USUARIOS = {
  admin: { correo: 'admin@macromet.com.co', contrasena: 'admin2026' },
  operario: { correo: 'soldador1@macromet.com.co', contrasena: 'operario2026' },
};

// Archivo donde auth.setup.js guarda la sesión del administrador.
export const SESION_ADMIN = 'playwright/.auth/admin.json';
