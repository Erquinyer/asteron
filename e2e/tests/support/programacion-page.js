import { expect } from '@playwright/test';

// Objeto de página: locators y acciones repetidas de Programación de planta y
// del modal "Nueva actividad". Las aserciones se quedan en los tests.
export class ProgramacionPage {
  constructor(page) {
    this.page = page;
    this.modal = page.getByRole('dialog', { name: 'Nueva actividad' });
    this.fecha = this.modal.getByLabel('Fecha');
    // Proyecto y Fase son selectores con búsqueda (SearchableSelect): un botón
    // que se anuncia como "Proyecto: <valor>" y abre una lista filtrable.
    this.proyecto = this.modal.getByRole('button', { name: /^Proyecto:/ });
    this.fase = this.modal.getByRole('button', { name: /^Fase del proyecto:/ });
    this.operario = this.modal.getByLabel('Operario');
    this.maquina = this.modal.getByLabel('Máquina / Equipo');
    this.observaciones = this.modal.getByLabel('Tarea / Observaciones');
    this.guardar = this.modal.getByRole('button', { name: 'Programar actividad' });
  }

  async goto() {
    await this.page.goto('/programacion');
  }

  async abrirNuevaActividad() {
    await this.page.getByRole('button', { name: 'Programar actividad' }).click();
  }

  // Elige proyecto y su fase "Corte". La fase solo aparece tras elegir proyecto
  // y sus opciones llegan por API: el botón de Fase queda deshabilitado mientras
  // cargan, y click() espera a que se habilite.
  async elegirProyectoYFase(proyecto) {
    await this.proyecto.click();
    await this.modal.getByLabel('Buscar proyecto por #, nombre o cliente').fill(proyecto.nombre);
    await this.modal.getByRole('button', { name: new RegExp(proyecto.nombre) }).click();
    await this.fase.click();
    await this.modal.getByLabel('Buscar fase por nombre o ítem').fill('Corte');
    await this.modal.getByRole('button', { name: /^Corte/ }).first().click();
    await expect(this.fase).toHaveAccessibleName(/^Fase del proyecto: Corte/);
  }

  // Grupo desplegable del proyecto. En la vista "Pendientes" (la que abre por
  // defecto) los grupos vienen abiertos y en la del día cerrados.
  grupoProyecto(proyecto) {
    return this.page.getByRole('button', { name: new RegExp(proyecto.nombre) });
  }

  async abrirGrupo(proyecto) {
    const grupo = this.grupoProyecto(proyecto);
    if ((await grupo.getAttribute('aria-expanded')) !== 'true') await grupo.click();
    await expect(grupo).toHaveAttribute('aria-expanded', 'true');
  }
}
