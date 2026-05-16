import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useSocketContext } from '../contexts/SocketContext.jsx'

export const Navbar = () => {
  const { user, logout }  = useAuth()
  const { connected }     = useSocketContext()
  const { projectId }     = useParams()   // will be undefined on /projects
  const navigate          = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <nav className="bg-gray-900 text-white px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <Link to="/projects" className="font-bold text-lg tracking-tight">DevBoard</Link>

        {/* Only show these links when inside a project */}
        {projectId && (
          <>
            <Link to={`/projects/${projectId}/board`}
              className="text-sm text-gray-400 hover:text-white transition-colors">
              Board
            </Link>
            <Link to={`/projects/${projectId}/members`}
              className="text-sm text-gray-400 hover:text-white transition-colors">
              Members
            </Link>
          </>
        )}
      </div>

      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5 text-sm text-gray-400">
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`} />
          {connected ? 'Live' : 'Offline'}
        </span>
        <span className="text-sm text-gray-300">{user?.name}</span>
        <button onClick={handleLogout}
          className="text-sm text-gray-400 hover:text-white transition-colors">
          Logout
        </button>
      </div>
    </nav>
  )
}