// Reglas de las fotos de evidencia: las mismas del backend (utils/evidencias.js).
// Aquí solo sirven para avisar antes de subir; el servidor vuelve a validar.
export const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp']
export const TAMANO_MAXIMO_MB = 5

// Mensaje de error para un archivo, o null si se puede subir
export const problemaFoto = (archivo) =>
  !TIPOS_PERMITIDOS.includes(archivo.type) ? 'Solo se permiten imágenes JPG, PNG o WEBP'
  : archivo.size > TAMANO_MAXIMO_MB * 1024 * 1024 ? `La foto supera el tamaño máximo permitido (${TAMANO_MAXIMO_MB} MB)`
  : null
