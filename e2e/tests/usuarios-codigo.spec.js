import { randomUUID } from 'node:crypto';
import { expect, test } from './support/fixtures.js';

// Verificación de DEF-11 (issue #25, Jira SCRUM-37) contra MySQL real: el código
// EMP-NNN automático se repetía en altas simultáneas (así se encontró, con varios
// workers de Playwright creando operarios) y se atascaba después de EMP-999.
test('altas simultáneas sin código no chocan y pasan de EMP-999 a EMP-1000', async ({ api }) => {
  // Arrange — el código EMP más alto queda en 999 o más: el borde que antes atascaba
  const roles = await (await api.get('admin/roles')).json();
  const id_rol = roles.find((r) => r.nombre === 'Operario').id_rol;
  const usuarios = await (await api.get('usuarios')).json();
  const numeros = usuarios.map((u) => /^EMP-(\d+)$/.exec(u.codigo_empleado || '')?.[1]).filter(Boolean).map(Number);
  const tope = Math.max(999, ...numeros.map((n) => n + 1));
  const lote = randomUUID().slice(0, 8);
  const nuevo = (i, extra = {}) => ({
    nombre: `Operario DEF-11 ${lote}-${i}`, correo: `def11-${lote}-${i}@e2e.test`, password: 'operario-e2e', id_rol, ...extra,
  });
  const borde = await api.post('usuarios', { data: nuevo('borde', { codigo_empleado: `EMP-${tope}` }) });
  expect(borde.status(), await borde.text()).toBe(201);

  // Act — 6 altas a la vez, sin código
  const respuestas = await Promise.all([1, 2, 3, 4, 5, 6].map((i) => api.post('usuarios', { data: nuevo(i) })));

  // Assert — todas creadas, con códigos distintos y consecutivos después del borde
  expect(respuestas.map((r) => r.status())).toEqual([201, 201, 201, 201, 201, 201]);
  const codigos = (await Promise.all(respuestas.map((r) => r.json()))).map((u) => u.codigo_empleado);
  expect(new Set(codigos).size).toBe(6);
  expect(codigos.map((c) => Number(c.slice(4))).sort((a, b) => a - b))
    .toEqual([1, 2, 3, 4, 5, 6].map((n) => tope + n));
});
