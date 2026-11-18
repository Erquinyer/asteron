# E2E de Asteron (Playwright)

## Cómo correrlos

```bash
cd e2e
pnpm install
pnpm exec playwright install chromium   # solo la primera vez
pnpm bd:pruebas                          # levanta mysql-test (Docker, puerto 3308)
pnpm test
```

No hace falta levantar el backend ni el frontend: Playwright hace todo esto solo, en puertos propios del E2E (3001 y 5174), así que no choca con un `pnpm dev` abierto:

1. Recrea la BD de pruebas desde `Data Base/asteron_v2.sql`.
2. Carga el seed y las acciones por rol.
3. Arranca el backend contra esa BD.
4. Arranca el frontend.

**Nunca usa la BD de desarrollo.** Puertos alternativos: `FRONT_PORT=5199 E2E_API_PORT=3099 pnpm test`.

Para comprobar la estabilidad: `pnpm exec playwright test --repeat-each=5`.

## Cómo escribir un test nuevo

- **Sesión**: los tests arrancan con la sesión del administrador ya iniciada (`tests/auth.setup.js` hace login por API una sola vez). Para probar el login por la interfaz, empieza sin sesión con `test.use({ storageState: { cookies: [], origins: [] } })`, como en `login-exitoso.spec.js`.
- **Datos**: lo que el test necesita se crea por API, no por la interfaz: `const api = await apiComo(USUARIOS.admin)` (de `tests/support/api.js`), y al final `api.dispose()`. Usa `unico('Prefijo')` para los nombres, porque los tests corren en paralelo sobre la misma BD.
- **Locators** accesibles (`getByRole`, `getByLabel`) y aserciones web-first. Nada de `waitForTimeout`.
- Las constantes del entorno (puertos, usuarios del seed, variables del backend) viven en `entorno.js`.
