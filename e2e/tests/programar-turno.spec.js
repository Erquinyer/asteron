import { expect, test } from './support/fixtures.js';
import { crearEscenarioTurno, programarTurnoPorApi } from './support/programacion.js';
import { ProgramacionPage } from './support/programacion-page.js';

// Flujo crítico C (semana 7): programar un turno de planta. Es lo que el líder
// de planta hace todos los días, y si falla, la planta no sabe quién trabaja
// en qué máquina ni el avance de las fases de cada proyecto.
// La sesión del administrador ya viene preparada por auth.setup.js y los datos
// se crean con el fixture "api" (tests/support/fixtures.js).

test('debe programar un turno para hoy y mostrarlo en el grupo de su proyecto', async ({ page, api }) => {
  // Arrange — operario, máquina y proyecto nuevos, creados por API
  const { operario, proyecto } = await crearEscenarioTurno(api);
  const programacion = new ProgramacionPage(page);
  await programacion.goto();
  await programacion.abrirNuevaActividad();

  // Act — la coordinación no elige equipo: lo hará el operario al iniciar
  await programacion.elegirProyectoYFase(proyecto);
  await programacion.operario.selectOption({ label: operario.nombre });
  await expect(programacion.modal).toContainText('La máquina o herramienta la elige el operario al iniciar');
  await programacion.guardar.click();

  // Assert
  await expect(page.getByRole('status').filter({ hasText: 'Actividad programada' })).toBeVisible();
  await expect(programacion.modal).toBeHidden();
  await expect(programacion.grupoProyecto(proyecto)).toContainText('1 turno');
  await programacion.abrirGrupo(proyecto);
  await expect(page.getByText(operario.nombre)).toBeVisible();
});

test('no debe ofrecer un operario que ya tiene un turno ese día', async ({ page, api }) => {
  // Arrange — el operario del escenario ocupado ya tiene turno hoy; el del libre no
  const ocupado = await crearEscenarioTurno(api);
  await programarTurnoPorApi(api, ocupado);
  const libre = await crearEscenarioTurno(api);
  const programacion = new ProgramacionPage(page);
  await programacion.goto();

  // Act
  await programacion.abrirNuevaActividad();

  // Assert — el libre sí aparece (la lista ya cargó) y el ocupado no
  await expect(programacion.operario.getByRole('option', { name: libre.operario.nombre })).toBeAttached();
  await expect(programacion.operario.getByRole('option', { name: ocupado.operario.nombre })).toHaveCount(0);
});

test('debe programar sin equipo y, al iniciar, buscar y elegir la herramienta', async ({ page, api }) => {
  // Arrange — "Corte" usa maquinaria pesada; el formulario no pide equipo
  const { operario, maquina, proyecto } = await crearEscenarioTurno(api);
  const programacion = new ProgramacionPage(page);
  await programacion.goto();
  await programacion.abrirNuevaActividad();
  await programacion.elegirProyectoYFase(proyecto);
  await programacion.operario.selectOption({ label: operario.nombre });
  await programacion.guardar.click();
  await expect(page.getByRole('status').filter({ hasText: 'Actividad programada' })).toBeVisible();
  await programacion.abrirGrupo(proyecto);
  const grupo = programacion.grupoProyecto(proyecto).locator('..');
  await expect(grupo).toContainText('La elige el operario');

  // Act — al iniciar se preguntan las herramientas: se busca la de la fase y se marca
  await grupo.getByRole('button', { name: 'Iniciar', exact: true }).click();
  const pregunta = page.getByRole('dialog', { name: '¿Qué herramientas vas a usar?' });
  await expect(pregunta.getByRole('button', { name: /^Iniciar actividad/ })).toBeDisabled();
  await pregunta.getByRole('searchbox', { name: 'Buscar herramienta' }).fill(maquina.codigo);
  await pregunta.getByRole('checkbox', { name: new RegExp(maquina.nombre) }).check();
  await pregunta.getByRole('button', { name: 'Iniciar actividad (1)' }).click();

  // Assert — queda en curso con el equipo elegido
  await expect(page.getByRole('status').filter({ hasText: 'Actividad iniciada' })).toBeVisible();
  await expect(pregunta).toBeHidden();
  await expect(grupo).toContainText(maquina.nombre);
  await expect(grupo).toContainText('En proceso');
});
