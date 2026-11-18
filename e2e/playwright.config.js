import { defineConfig, devices } from '@playwright/test';
import { API_PORT, BACKEND_ENV, FRONT_PORT, FRONT_URL, SESION_ADMIN } from './entorno.js';

// Antes de correr: "pnpm bd:pruebas" levanta la BD de pruebas (mysql-test, puerto 3308).
// Playwright recrea esa BD con el seed y levanta el backend y el frontend por su cuenta.
export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: FRONT_URL,
    // Guarda la traza solo cuando un test falla y se reintenta (se abre con "pnpm report")
    trace: 'on-first-retry',
  },
  // Lista en la terminal + reporte HTML que se abre con "pnpm report"
  reporter: [['list'], ['html', { open: 'never' }]],
  retries: process.env.CI ? 1 : 0,
  projects: [
    // Inicia sesión una sola vez por API y guarda la sesión para los demás tests
    { name: 'setup', testMatch: /.*\.setup\.js/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: SESION_ADMIN },
      dependencies: ['setup'],
    },
  ],
  webServer: [
    {
      // Recrea la BD de pruebas con el seed y arranca el backend contra ella.
      // BACKEND_ENV sobrescribe backend/.env.
      command: 'node ../e2e/preparar-bd.js && node server.js',
      cwd: '../backend',
      env: BACKEND_ENV,
      url: `http://localhost:${API_PORT}/api/health`,
      reuseExistingServer: false,
    },
    {
      // Se lanza vite con node directamente para que Playwright pueda detenerlo al terminar.
      command: `node node_modules/vite/bin/vite.js --port ${FRONT_PORT} --strictPort`,
      cwd: '../frontend',
      url: FRONT_URL,
      // false: si el puerto ya está ocupado (por ejemplo, un "pnpm dev" apuntando a la
      // BD de desarrollo), Playwright falla en vez de usar ese servidor.
      reuseExistingServer: false,
      // Vite da prioridad a esta variable sobre frontend/.env
      env: { VITE_API_URL: `http://localhost:${API_PORT}/api` },
    },
  ],
});
