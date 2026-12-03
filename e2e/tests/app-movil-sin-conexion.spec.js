import { expect, test } from './support/fixtures.js';
import { crearEscenarioTurno, programarTurnoPorApi } from './support/programacion.js';

// SC-05 (docs/cambios/sin-conexion.md): sin señal, el operario inicia (eligiendo la
// herramienta de la copia guardada) y completa; la app lo guarda en el celular y,
// al volver la señal, lo envía con la hora en que lo hizo.
test.use({ storageState: { cookies: [], origins: [] }, viewport: { width: 390, height: 844 }, hasTouch: true });

test('sin señal se inicia y completa; al volver la señal se envía con la hora del celular', async ({ page, context, api }) => {
  // Arrange — un turno de Corte programado hoy para un operario nuevo (por API)
  const escenario = await crearEscenarioTurno(api);
  const { operario, maquina, proyecto } = escenario;
  const turno = await programarTurnoPorApi(api, escenario);

  await page.goto('/m/login');
  await page.getByLabel('Correo corporativo').fill(operario.correo);
  await page.getByLabel('Contraseña', { exact: true }).fill('operario-e2e');
  // Con la lista llega también la copia de las herramientas de cada actividad
  const copiaHerramientas = page.waitForResponse((r) => r.url().includes(`/programacion/${turno.id_programacion}/equipos`));
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  const politica = page.getByRole('dialog', { name: /tratamiento de datos/ });
  await politica.getByRole('checkbox').check();
  await politica.getByRole('button', { name: 'Aceptar y continuar' }).click();
  await copiaHerramientas;

  // Act 1 — se pierde la señal: iniciar con la herramienta de la copia
  await context.setOffline(true);
  await expect(page.getByRole('status').filter({ hasText: 'Sin conexión' })).toBeVisible();
  await page.getByRole('button', { name: `Iniciar Corte de ${proyecto.nombre}` }).click();
  const hoja = page.getByRole('dialog', { name: '¿Qué herramientas vas a usar?' });
  await expect(hoja.getByRole('note')).toContainText('disponibilidad sin confirmar');
  await hoja.getByRole('searchbox', { name: 'Buscar herramienta' }).fill(maquina.codigo);
  await hoja.getByText(maquina.nombre).click();
  await hoja.getByRole('button', { name: 'Iniciar actividad (1)' }).click();

  const enCurso = page.getByRole('region', { name: 'En curso: Corte' });
  await expect(enCurso.getByText('Pendiente de enviar')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: '1 acción por enviar' })).toBeVisible();

  // Act 2 — completar, todavía sin señal
  await enCurso.getByRole('button', { name: 'Completar' }).click();
  await page.getByRole('dialog', { name: '¿Terminaste Corte?' }).getByRole('button', { name: 'Completar actividad' }).click();
  await expect(enCurso).toBeHidden();
  await expect(page.getByRole('status').filter({ hasText: '2 acciones por enviar' })).toBeVisible();

  // Act 3 — vuelve la señal: la app envía sola
  await context.setOffline(false);
  await expect(page.getByRole('status').filter({ hasText: '2 acciones enviadas' })).toBeVisible();

  // Assert — en el servidor: completada y con las dos acciones registradas
  const registros = await (await api.get(`programacion/${turno.id_programacion}/sincronizaciones`)).json();
  expect(registros.map((r) => r.accion)).toEqual(['iniciar', 'completar']);
  // Sin motivo: ninguna hora se ajustó (si falla, el motivo dice qué regla saltó)
  expect(registros.map((r) => r.motivo)).toEqual([null, null]);
  const turnos = await (await api.get(`programacion?proyecto=${proyecto.id_proyecto}`)).json();
  expect(turnos.find((t) => t.id_programacion === turno.id_programacion).estado).toBe('completado');
});
