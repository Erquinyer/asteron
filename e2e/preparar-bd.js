import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BACKEND_ENV } from './entorno.js';

const raiz = fileURLToPath(new URL('..', import.meta.url));

function correr(comando, args, opciones) {
  try {
    execFileSync(comando, args, { cwd: raiz, stdio: 'pipe', ...opciones });
  } catch (err) {
    console.error(
      `Falló "${comando} ${args.join(' ')}" al preparar la BD de pruebas (127.0.0.1:3308). ` +
        '¿Está levantada? Corre "pnpm bd:pruebas" en e2e/.\n' +
        String(err.stderr ?? err.message),
    );
    process.exit(1);
  }
}

// Antes de la suite: la BD de pruebas se recrea desde el esquema (el script
// empieza con DROP DATABASE), se carga el seed y después las acciones por rol
// (migrate_acciones_modulo.js: la tabla no está en el esquema, y el seed borra
// los roles, lo que la vaciaría en cascada). Así cada corrida parte de los
// mismos usuarios, roles y catálogos. Lo que cada test necesita además
// (clientes, pedidos, turnos…) lo crea por API con valores únicos.
//
// Lo corre el webServer del backend justo antes de "node server.js" (ver
// playwright.config.js), no un globalSetup: Playwright levanta los webServer
// antes del globalSetup, y borrar la BD con el backend ya conectado deja su
// conexión inactiva apuntando a una base que ya no existe.
correr(
  'docker',
  ['compose', 'exec', '-T', 'mysql-test', 'mysql', '-uroot', `-p${BACKEND_ENV.DB_PASSWORD}`],
  { input: readFileSync(`${raiz}/Data Base/asteron_v2.sql`) },
);
for (const script of ['scripts/seed.js', 'scripts/migrate_acciones_modulo.js']) {
  correr('node', [script], {
    cwd: `${raiz}/backend`,
    env: { ...process.env, ...BACKEND_ENV },
  });
}
