import { useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'
import TopBar from '../components/layout/TopBar'
import PoliticaDatosModal from '../components/PoliticaDatosModal'
import { getUser } from '../utils/auth'
import { usaInterfazMovil } from '../movil/plataforma'

const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen]           = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const user = getUser()
  const [politicaPendiente, setPoliticaPendiente] = useState(!!user?.politica_pendiente)

  // En la app nativa, quien ya tiene interfaz móvil no ve la web
  if (usaInterfazMovil(user?.rol)) return <Navigate to="/m/hoy" replace />

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(c => !c)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <TopBar
          user={user}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6 bg-bg">
          <Outlet />
        </main>
      </div>

      {politicaPendiente && <PoliticaDatosModal onAceptada={() => setPoliticaPendiente(false)} />}
    </div>
  )
}

export default AppLayout
