// Se carga antes de cada archivo de pruebas (setupFiles en vite.config.js).
// Agrega los matchers de jest-dom: toBeInTheDocument, toBeDisabled, toHaveAttribute…
import '@testing-library/jest-dom/vitest'
// IndexedDB en memoria: jsdom no lo trae y la app móvil lo usa sin conexión (SC-05)
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Desmonta lo renderizado y limpia la sesión guardada entre un test y otro
afterEach(() => {
  cleanup()
  localStorage.clear()
})
