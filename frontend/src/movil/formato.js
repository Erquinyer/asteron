// Formatos de la pantalla Hoy. Las fechas se arman con componentes locales:
// toISOString() pasa a UTC y en Colombia adelanta un día en la tarde y la noche.
const DIAS  = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

// 'YYYY-MM-DD' de hoy (o de la fecha dada), en hora local
export const hoyLocal = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// 'YYYY-MM-DD' de una columna DATE (llega como texto ISO)
export const isoDia = (v) => String(v ?? '').slice(0, 10)

// "Miércoles 2 dic"; corta: "Mié 2 dic"
export const fechaLarga = (d = new Date()) => `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`
export const fechaCorta = (iso) => {
  const [a, m, d] = isoDia(iso).split('-').map(Number)
  const f = new Date(a, m - 1, d)
  return `${DIAS[f.getDay()].slice(0, 3)} ${d} ${MESES[m - 1]}`
}

// "07:02"
export const horaCorta = (v) => {
  const d = new Date(v)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Minutos → "1 h 30 min", "45 min", "2 h"
export const duracion = (min) => {
  if (min == null) return '—'
  const h = Math.floor(min / 60), m = Math.round(min % 60)
  return h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`
}

// Milisegundos → "01:24:10"
export const cronometro = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':')
}

// Herramientas de una actividad: el API las manda como JSON (utils/equiposActividad.js)
export const equiposDe = (item) => {
  const e = item?.equipos
  if (Array.isArray(e)) return e
  try { return JSON.parse(e) || [] } catch { return [] }
}
