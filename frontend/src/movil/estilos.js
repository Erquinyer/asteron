// Clases compartidas de la interfaz móvil. Usan los mismos tokens de la web
// (tailwind.config.js, index.css); lo propio del celular es el tamaño: botones y
// campos de 56 px (h-14) para usarlos con guantes, y texto base de 16 px.
export const tarjeta = 'bg-surface border border-border rounded-card shadow-card dark:shadow-card-dk'

export const botonPrincipal =
  'h-14 w-full rounded-card bg-primary hover:bg-primary-hover text-white text-[16px] font-semibold shadow-btn ' +
  'flex items-center justify-center gap-2 disabled:opacity-60'

export const botonSecundario =
  'h-14 w-full rounded-card border border-border-strong bg-surface text-ink text-[16px] font-semibold ' +
  'flex items-center justify-center gap-2 disabled:opacity-60'

export const campo =
  'h-14 w-full rounded-control border border-border bg-surface2 px-4 text-[16px] text-ink ' +
  'placeholder:text-faint focus:outline-none focus:ring-2 focus:ring-primary/40'

export const etiqueta = 'block text-[14px] font-semibold text-ink mb-2'

// Etiquetas pequeñas al estilo de la web (Dashboard): Geist Mono en mayúsculas
export const etiquetaMono = 'font-mono text-[10.5px] font-semibold uppercase tracking-[.08em] text-faint'
