import { expect, test } from '@playwright/test';

import { USUARIOS } from '../entorno.js';

const { correo, contrasena } = USUARIOS.admin;

// Este test prueba el login por la interfaz: arranca sin la sesión guardada.
test.use({ storageState: { cookies: [], origins: [] } });

test('debe entrar al dashboard y saludar al usuario cuando las credenciales son válidas', async ({ page }) => {
  // Arrange
  await page.goto('/login');

  // Act
  await page.getByLabel('Correo electrónico').fill(correo);
  // exact: el botón "Mostrar contraseña" también contiene la palabra "contraseña"
  await page.getByLabel('Contraseña', { exact: true }).fill(contrasena);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();

  // Assert
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: /Administrador/ })).toBeVisible();
});
