import { X } from 'lucide-react'

// Hoja que sube desde abajo: en el celular reemplaza a los modales centrados de
// la web (el contenido queda al alcance del pulgar).
export default function HojaInferior({ titulo, onClose, children }) {
  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40" aria-hidden="true" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={titulo}
        className="relative bg-surface rounded-t-[20px] shadow-modal max-h-[90vh] overflow-y-auto
          px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3 mb-4">
          <h2 className="text-[20px] font-semibold text-ink">{titulo}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar"
            className="h-12 w-12 -mr-3 -mt-2 flex items-center justify-center text-muted">
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
