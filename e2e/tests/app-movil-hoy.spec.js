import { expect, test } from './support/fixtures.js';
import { crearEscenarioTurno, programarTurnoPorApi } from './support/programacion.js';

// App móvil, fase 1 (docs/proyecto/app-movil-analisis.md): el operario, desde el
// celular, inicia su actividad eligiendo la herramienta, guarda el avance y la
// completa. Pantalla de celular y sin la sesión del administrador: entra el
// operario del escenario por el login de la app (/m/login).
test.use({ storageState: { cookies: [], origins: [] }, viewport: { width: 390, height: 844 }, hasTouch: true });

test('el operario inicia, ajusta el avance y completa su actividad desde la app', async ({ page, api }) => {
  // Arrange — un turno de Corte programado hoy para un operario nuevo (por API)
  const escenario = await crearEscenarioTurno(api);
  const { operario, maquina, proyecto } = escenario;
  await programarTurnoPorApi(api, escenario);

  await page.goto('/m/login');
  await page.getByLabel('Correo corporativo').fill(operario.correo);
  await page.getByLabel('Contraseña', { exact: true }).fill('operario-e2e');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/m\/hoy$/);

  // Un usuario nuevo debe autorizar el tratamiento de datos (Ley 1581) antes de seguir
  const politica = page.getByRole('dialog', { name: /tratamiento de datos/ });
  await politica.getByRole('checkbox').check();
  await politica.getByRole('button', { name: 'Aceptar y continuar' }).click();
  await expect(politica).toBeHidden();

  // Act 1 — iniciar: Corte pide maquinaria pesada; se busca por código y se marca
  await page.getByRole('button', { name: `Iniciar Corte de ${proyecto.nombre}` }).click();
  const hoja = page.getByRole('dialog', { name: '¿Qué herramientas vas a usar?' });
  await hoja.getByRole('searchbox', { name: 'Buscar herramienta' }).fill(maquina.codigo);
  await hoja.getByText(maquina.nombre).click();
  await hoja.getByRole('button', { name: 'Iniciar actividad (1)' }).click();

  const enCurso = page.getByRole('region', { name: 'En curso: Corte' });
  await expect(enCurso).toBeVisible();
  await expect(enCurso.getByRole('list', { name: 'Herramientas en uso' })).toContainText(maquina.nombre);

  // Act 2 — avance (SC-04: el operario ajusta el de su actividad)
  await enCurso.getByRole('slider', { name: 'Avance' }).fill('40');
  await enCurso.getByRole('button', { name: 'Guardar avance' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Avance guardado' })).toBeVisible();

  // Act 3 — completar, sin fotos
  await enCurso.getByRole('button', { name: 'Completar' }).click();
  await page.getByRole('dialog', { name: '¿Terminaste Corte?' }).getByRole('button', { name: 'Completar actividad' }).click();

  // Assert — ya no hay actividad en curso ni pendientes para hoy
  await expect(page.getByRole('status').filter({ hasText: 'Actividad completada' })).toBeVisible();
  await expect(enCurso).toBeHidden();
  await expect(page.getByText('No tienes actividades programadas para hoy.')).toBeVisible();
});
