import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as projectsApi from '../api/projects.js'
import { Navbar } from '../components/Navbar.jsx'

export const ProjectsPage = () => {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState({ name: '', description: '' })

  // useQuery fetches data and caches it under the key ['projects']
  const { data, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn:  () => projectsApi.getProjects().then((r) => r.data.data),
  })

  // useMutation handles create/update/delete operations
  const createMutation = useMutation({
    mutationFn: (data) => projectsApi.createProject(data),
    onSuccess: () => {
      // Invalidate the cache so the list re-fetches automatically
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setShowForm(false)
      setForm({ name: '', description: '' })
    },
  })

  const handleCreate = (e) => {
    e.preventDefault()
    createMutation.mutate(form)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Your Projects</h1>
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            + New Project
          </button>
        </div>

        {/* Create project form */}
        {showForm && (
          <form onSubmit={handleCreate}
            className="bg-white border border-gray-200 rounded-xl p-5 mb-6 space-y-3">
            <input
              placeholder="Project name" required autoFocus
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <textarea
              placeholder="Description (optional)" rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            <div className="flex gap-2">
              <button type="submit"
                disabled={createMutation.isPending}
                className="bg-blue-600 text-white text-sm px-4 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                {createMutation.isPending ? 'Creating…' : 'Create'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="text-sm text-gray-500 hover:text-gray-700 px-4 py-1.5">
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Project list */}
        {isLoading ? (
          <p className="text-gray-500 text-sm">Loading…</p>
        ) : data?.length === 0 ? (
          <p className="text-gray-500 text-sm">No projects yet. Create one above.</p>
        ) : (
          <div className="grid gap-3">
            {data?.map((project) => (
              <Link key={project.id} to={`/projects/${project.id}/board`}
                className="bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-sm transition-all block">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-semibold text-gray-900">{project.name}</h2>
                    {project.description && (
                      <p className="text-sm text-gray-500 mt-0.5">{project.description}</p>
                    )}
                  </div>
                  <div className="flex gap-3 text-xs text-gray-400 shrink-0 ml-4">
                    <span>{project._count?.issues ?? 0} issues</span>
                    <span>{project._count?.members ?? 0} members</span>
                    <span className="text-blue-600 font-medium">{project.myRole}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}