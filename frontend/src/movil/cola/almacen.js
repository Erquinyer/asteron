// Almacén del celular para trabajar sin conexión (SC-05, docs/cambios/sin-conexion.md).
// IndexedDB y no localStorage: localStorage solo guarda unos 5 MB de texto y una
// foto puede pesar 5 MB. Dos almacenes:
//   acciones → la cola de lo que el operario hizo sin señal, en orden
//   copias   → la última lista de actividades y las herramientas de cada una
const NOMBRE = 'asteron-movil'
const VERSION = 1

let conexion = null
function abrir() {
  if (conexion) return conexion
  conexion = new Promise((resolve, reject) => {
    const pedido = indexedDB.open(NOMBRE, VERSION)
    pedido.onupgradeneeded = () => {
      const db = pedido.result
      if (!db.objectStoreNames.contains('acciones')) db.createObjectStore('acciones', { keyPath: 'id_accion' })
      if (!db.objectStoreNames.contains('copias')) db.createObjectStore('copias')
    }
    pedido.onsuccess = () => resolve(pedido.result)
    pedido.onerror = () => { conexion = null; reject(pedido.error) }
  })
  return conexion
}

// Ejecuta una operación sobre un almacén y espera a que la transacción termine
async function operar(almacen, modo, fn) {
  const db = await abrir()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(almacen, modo)
    const pedido = fn(tx.objectStore(almacen))
    tx.oncomplete = () => resolve(pedido?.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

// ── Cola de acciones ─────────────────────────────────────────────────────────
// { id_accion, id_usuario, tipo, id_programacion, id_proyecto, creada (ISO),
//   orden, estado: 'pendiente' | 'conflicto', error, datos, resumen }
export const guardarAccion = (accion) => operar('acciones', 'readwrite', s => s.put(accion))
export const quitarAccion  = (idAccion) => operar('acciones', 'readwrite', s => s.delete(idAccion))

// Las del usuario, en el orden en que se hicieron. Las de otra persona que usó
// el mismo celular se quedan guardadas: no se envían con esta sesión.
export async function listarAcciones(idUsuario) {
  const todas = await operar('acciones', 'readonly', s => s.getAll())
  return (todas || [])
    .filter(a => a.id_usuario === idUsuario)
    .sort((a, b) => a.orden - b.orden)
}

// ── Copias para leer sin señal ──────────────────────────────────────────────
export const guardarCopia = (clave, valor) =>
  operar('copias', 'readwrite', s => s.put({ valor, guardada: new Date().toISOString() }, clave))
export const leerCopia = (clave) => operar('copias', 'readonly', s => s.get(clave))

// Solo para las pruebas: cierra la conexión para empezar de cero
export const _reiniciar = async () => {
  if (conexion) (await conexion).close()
  conexion = null
}
