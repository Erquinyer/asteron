// Equipos (máquinas o herramientas) de una actividad de planta. Viven en la
// tabla programacion_equipos (una actividad puede usar varios, SC-02). Estos
// fragmentos se agregan al SELECT de cualquier consulta sobre programacion_planta:
//   maquina  → texto para mostrar: "Tronzadora [TZ-01], Pulidora [PU-02]" (o NULL)
//   equipos  → lista [{ id_maquina, codigo, nombre, categoria }] (JSON) (o NULL)
export const columnasEquipos = (alias = 'pp') => `
  (SELECT GROUP_CONCAT(CONCAT(m.nombre, IF(m.codigo IS NULL OR m.codigo = '', '', CONCAT(' [', m.codigo, ']')))
                       ORDER BY m.nombre SEPARATOR ', ')
   FROM programacion_equipos pe JOIN maquinaria m ON m.id_maquina = pe.id_maquina
   WHERE pe.id_programacion = ${alias}.id_programacion) AS maquina,
  (SELECT JSON_ARRAYAGG(JSON_OBJECT('id_maquina', m.id_maquina, 'codigo', m.codigo, 'nombre', m.nombre, 'categoria', m.categoria))
   FROM programacion_equipos pe JOIN maquinaria m ON m.id_maquina = pe.id_maquina
   WHERE pe.id_programacion = ${alias}.id_programacion) AS equipos`
