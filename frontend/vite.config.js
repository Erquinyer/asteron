import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    // Matchers de jest-dom y limpieza entre tests (ver src/test/setup.js)
    setupFiles: ['./src/test/setup.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      // Sin `include`, v8 solo mide los archivos que los tests cargan — por
      // eso la cifra venía saliendo artificialmente alta (97%+ sobre 6
      // archivos). Con `include: ['src/**']` se mide todo el frontend real.
      include: ['src/**'],
      exclude: ['src/main.jsx', 'src/**/*.test.{js,jsx}', 'src/test/**'],
      // ⚠️ Cobertura real medida sobre todo src/: lines 3,13% · statements
      // 2,98% · functions 2,02% · branches 2,63% — muy por debajo del piso
      // del plan (30% desde la semana 2, 60% hoy). Sin `include`, esto venía
      // marcando 97%+ porque solo medía los 6 archivos que los tests
      // cargan. El umbral queda fijado en lo real (regla de trinquete: no
      // puede bajar) — hace falta que el grupo sume tests de componentes
      // (Sidebar, TopBar, páginas, hooks, router guards) para cerrar esto.
      // Sube con las pruebas de evidencias, teclado y login (gabriel/develop):
      // lines 7,4% · statements 6,9% · functions 5,3% · branches 5,87%.
      // Sube con las pruebas de IniciarActividadModal (equipo elegido al iniciar):
      // lines 11,9% · statements 10,9% · functions 7,5% · branches 8%.
      // Sube con la base de la interfaz móvil (src/movil, entrega 2 de la fase 1):
      // lines 17,5% · statements 16,3% · functions 12,9% · branches 11,4%.
      // Sube con la pantalla Hoy del operario (entrega 3):
      // lines 21,7% · statements 20,5% · functions 17,3% · branches 15%.
      // Sube con la cola sin conexión de la app (SC-05, entrega 2):
      // lines 27,4% · statements 26% · functions 20,8% · branches 17,4%.
      thresholds: {
        lines: 27,
        functions: 20,
        branches: 17,
        statements: 25,
      },
    },
  },
});