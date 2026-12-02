import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'
import { loginRequest } from '../api/auth.service'
import { login } from '../utils/auth'
import { validarEmail } from '../utils/validaciones'
import { Logo } from '../components/Logo'
import { correoRecordado, recordarCorreo } from './plataforma'
import { botonPrincipal, campo, etiqueta, tarjeta } from './estilos'

// Inicio de sesión de la app (diseño de referencia 01). Recuerda el correo para
// que al día siguiente el operario solo escriba la contraseña.
export default function LoginMovil() {
  const navigate = useNavigate()
  const [correo,     setCorreo]     = useState(correoRecordado)
  const [contrasena, setContrasena] = useState('')
  const [recordar,   setRecordar]   = useState(() => Boolean(correoRecordado()))
  const [verClave,   setVerClave]   = useState(false)
  const [error,      setError]      = useState('')
  const [cargando,   setCargando]   = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validarEmail(correo)) { setError('Ingresa un correo válido'); return }
    if (!contrasena) { setError('Ingresa tu contraseña'); return }
    setError('')
    setCargando(true)
    try {
      const { data } = await loginRequest(correo.trim(), contrasena)
      recordarCorreo(recordar ? correo.trim() : '')
      login(data.user)
      navigate('/m/hoy', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo conectar con el servidor')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col px-5 pt-14 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center gap-2 mb-10">
        <Logo stacked size="xl" />
        <p className="text-[15px] text-muted">Gestión de producción · Macromet</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex-1 flex flex-col">
        <div className={`${tarjeta} p-5 space-y-5`}>
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-control bg-error/10 border border-error/30 px-4 py-3">
              <AlertCircle size={18} className="text-error shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[15px] text-error">{error}</p>
            </div>
          )}

          <div>
            <label htmlFor="m-correo" className={etiqueta}>Correo corporativo</label>
            <input id="m-correo" type="email" inputMode="email" autoComplete="username"
              value={correo} onChange={e => setCorreo(e.target.value)}
              placeholder="nombre@macromet.com.co" className={campo} />
          </div>

          <div>
            <label htmlFor="m-contrasena" className={etiqueta}>Contraseña</label>
            <div className="relative">
              <input id="m-contrasena" type={verClave ? 'text' : 'password'} autoComplete="current-password"
                value={contrasena} onChange={e => setContrasena(e.target.value)}
                placeholder="Ingresa tu contraseña" className={`${campo} pr-14`} />
              <button type="button" onClick={() => setVerClave(v => !v)}
                aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-1 top-1 h-12 w-12 flex items-center justify-center text-muted">
                {verClave ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-3 min-h-12 text-[15px] text-ink">
            <input type="checkbox" checked={recordar} onChange={e => setRecordar(e.target.checked)}
              className="h-6 w-6 rounded-badge accent-primary" />
            Recordar mi correo
          </label>

          <Link to="/forgot-password" className="inline-flex min-h-12 items-center text-[15px] font-semibold text-primary">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <div className="mt-auto pt-8 space-y-4">
          <button type="submit" disabled={cargando} className={botonPrincipal}>
            {cargando ? 'Ingresando…' : 'Iniciar sesión'}
          </button>
          <Link to="/politica-datos" className="block text-center text-[14px] text-muted">
            Política de tratamiento de datos
          </Link>
        </div>
      </form>
    </div>
  )
}
