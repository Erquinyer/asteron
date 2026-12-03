import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { ChevronRight, Info, Lock, LogOut, Moon, Shield } from 'lucide-react'
import toast from 'react-hot-toast'
import { changePassword } from '../api/perfil.service'
import { getUser, logout } from '../utils/auth'
import { initials } from '../utils/initials'
import { validarPassword } from '../utils/validaciones'
import { useDarkMode } from '../context/DarkModeContext'
import HojaInferior from './componentes/HojaInferior'
import { botonPrincipal, botonSecundario, campo, etiqueta, tarjeta } from './estilos'

const fila = 'w-full min-h-14 flex items-center gap-3 px-4 text-left text-[16px] text-ink'

function CambiarContrasena({ onClose }) {
  const [form, setForm]         = useState({ actual: '', nueva: '', confirmar: '' })
  const [error, setError]       = useState('')
  const [guardando, setGuardando] = useState(false)
  const cambiar = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const guardar = async (e) => {
    e.preventDefault()
    if (!form.actual) { setError('Escribe tu contraseña actual'); return }
    const { valido, mensaje } = validarPassword(form.nueva)
    if (!valido) { setError(mensaje); return }
    if (form.nueva !== form.confirmar) { setError('Las contraseñas nuevas no coinciden'); return }
    setGuardando(true)
    try {
      await changePassword({ actual: form.actual, nueva: form.nueva })
      toast.success('Contraseña cambiada')
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo cambiar la contraseña')
    } finally {
      setGuardando(false)
    }
  }

  const campos = [
    ['actual', 'Contraseña actual', 'current-password'],
    ['nueva', 'Contraseña nueva', 'new-password'],
    ['confirmar', 'Confirmar contraseña nueva', 'new-password'],
  ]
  return (
    <HojaInferior titulo="Cambiar contraseña" onClose={onClose}>
      <form onSubmit={guardar} noValidate className="space-y-4">
        {error && <p role="alert" className="text-[15px] text-error">{error}</p>}
        {campos.map(([nombre, texto, auto]) => (
          <div key={nombre}>
            <label htmlFor={`m-${nombre}`} className={etiqueta}>{texto}</label>
            <input id={`m-${nombre}`} name={nombre} type="password" autoComplete={auto}
              value={form[nombre]} onChange={cambiar} className={campo} />
          </div>
        ))}
        <p className="text-[14px] text-muted">Mínimo 8 caracteres e incluir un número.</p>
        <button type="submit" disabled={guardando} className={botonPrincipal}>
          {guardando ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </form>
    </HojaInferior>
  )
}

// Perfil del operario (diseño de referencia 06)
export default function PerfilMovil() {
  const navigate = useNavigate()
  const user = getUser()
  const [oscuro, setOscuro] = useDarkMode()
  const [cambiandoClave, setCambiandoClave] = useState(false)

  const cola = useOutletContext()?.cola
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const porEnviar = cola?.acciones.length || 0
  const cerrarSesion = () => { logout(); navigate('/m/login', { replace: true }) }
  // Con acciones sin enviar se avisa: quedan guardadas y se envían al volver a entrar
  const salir = () => (porEnviar ? setConfirmarSalida(true) : cerrarSesion())

  return (
    <div className="flex flex-col min-h-full">
      <h1 className="text-[28px] font-semibold text-ink mb-5">Perfil</h1>

      <div className={`${tarjeta} p-4 flex items-center gap-4 mb-4`}>
        <div aria-hidden="true"
          className="h-16 w-16 rounded-full bg-primary text-white text-[22px] font-semibold flex items-center justify-center">
          {initials(user?.nombre)}
        </div>
        <div className="min-w-0">
          <p className="text-[18px] font-semibold text-ink truncate">{user?.nombre}</p>
          <span className="inline-block mt-1 rounded-badge bg-primary/10 text-primary text-[13px] font-semibold px-2 py-0.5">
            {user?.rol}
          </span>
          <p className="text-[14px] text-muted truncate mt-1">{user?.correo}</p>
        </div>
      </div>

      <div className={`${tarjeta} divide-y divide-border overflow-hidden`}>
        <button type="button" className={fila} onClick={() => setCambiandoClave(true)}>
          <Lock size={20} className="text-muted" aria-hidden="true" />
          <span className="flex-1">Cambiar contraseña</span>
          <ChevronRight size={20} className="text-faint" aria-hidden="true" />
        </button>
        <button type="button" className={fila} onClick={() => navigate('/politica-datos')}>
          <Shield size={20} className="text-muted" aria-hidden="true" />
          <span className="flex-1">Política de tratamiento de datos</span>
          <ChevronRight size={20} className="text-faint" aria-hidden="true" />
        </button>
        <div className={fila}>
          <Moon size={20} className="text-muted" aria-hidden="true" />
          <span className="flex-1" id="m-tema-oscuro">Tema oscuro</span>
          <button type="button" role="switch" aria-checked={oscuro} aria-labelledby="m-tema-oscuro"
            onClick={() => setOscuro(!oscuro)}
            className={`relative h-8 w-14 rounded-full transition-colors ${oscuro ? 'bg-primary' : 'bg-border-strong'}`}>
            <span aria-hidden="true"
              className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow transition-transform
                ${oscuro ? 'translate-x-6' : ''}`} />
          </button>
        </div>
        <div className={fila}>
          <Info size={20} className="text-muted" aria-hidden="true" />
          <span className="flex-1">Asteron · app móvil, fase 1</span>
        </div>
      </div>

      <div className="mt-auto pt-8">
        <button type="button" onClick={salir}
          className="h-14 w-full rounded-card border border-error/50 text-error text-[16px] font-semibold
            flex items-center justify-center gap-2">
          <LogOut size={20} aria-hidden="true" /> Cerrar sesión
        </button>
      </div>

      {cambiandoClave && <CambiarContrasena onClose={() => setCambiandoClave(false)} />}
      {confirmarSalida && (
        <HojaInferior titulo="Tienes acciones sin enviar" onClose={() => setConfirmarSalida(false)}>
          <p className="text-[16px] text-ink mb-5">
            {porEnviar === 1 ? 'Hay 1 acción' : `Hay ${porEnviar} acciones`} guardadas en este celular. Si cierras sesión,
            se enviarán cuando vuelvas a entrar con tu usuario.
          </p>
          <div className="space-y-3">
            <button type="button" onClick={cerrarSesion}
              className="h-14 w-full rounded-card bg-error text-white text-[16px] font-semibold">Cerrar sesión de todos modos</button>
            <button type="button" onClick={() => setConfirmarSalida(false)} className={botonSecundario}>Cancelar</button>
          </div>
        </HojaInferior>
      )}
    </div>
  )
}
