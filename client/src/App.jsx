import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute }   from './components/ProtectedRoute.jsx'
import { LoginPage }        from './pages/LoginPage.jsx'
import { RegisterPage }     from './pages/RegisterPage.jsx'
import { ProjectsPage }     from './pages/ProjectsPage.jsx'
import { BoardPage }        from './pages/BoardPage.jsx'
import { IssuePage }        from './pages/IssuePage.jsx'      
import { MembersPage }      from './pages/MembersPage.jsx'
export default function App() {
  return (
    <Routes>
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* These routes require login */}
      <Route path="/projects" element={
        <ProtectedRoute><ProjectsPage /></ProtectedRoute>
      } />
      <Route path="/projects/:projectId/board" element={
        <ProtectedRoute><BoardPage /></ProtectedRoute>
      } />
      <Route path="/projects/:projectId/issues/:issueNumber" element={
        <ProtectedRoute><IssuePage /></ProtectedRoute>
      } />
      <Route path="/projects/:projectId/members" element={
        <ProtectedRoute><MembersPage /></ProtectedRoute>
      } />
      
      {/* Default redirect */}
      <Route path="*" element={<Navigate to="/projects" replace />} />
    </Routes>
  )
}
// export default function App() {
//   return <h1 style={{ color: 'red', fontSize: '2rem' }}>Router works</h1>
// }