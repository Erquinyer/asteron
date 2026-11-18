import { expect, test as setup } from '@playwright/test';
import { SESION_ADMIN, USUARIOS } from '../entorno.js';
import { iniciarSesionPorApi } from './support/api.js';

// Corre una sola vez antes de la suite (proyecto "setup" en playwright.config.js).
// La sesión de Asteron vive en localStorage, no en cookies: se guarda ahí el
// mismo valor que deja el login de la interfaz y se exporta como storageState.
setup('preparar la sesión del administrador', async ({ page }) => {
  const user = await iniciarSesionPorApi(USUARIOS.admin);

  await page.goto('/login');
  await page.evaluate((valor) => localStorage.setItem('asteron_auth', valor), JSON.stringify(user));
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.context().storageState({ path: SESION_ADMIN });
});
