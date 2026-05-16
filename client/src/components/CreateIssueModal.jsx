import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as issuesApi from '../api/issues.js'

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']
const LABELS     = ['BUG', 'FEATURE', 'TASK', 'IMPROVEMENT']

export const CreateIssueModal = ({ projectId, defaultStatus, onClose }) => {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    title:       '',
    description: '',
    priority:    'MEDIUM',
    label:       '',
    status:      defaultStatus ?? 'BACKLOG',
  })

//   const mutation = useMutation({
//     mutationFn: (data) => issuesApi.createIssue(projectId, data),
//     onSuccess: (res) => {
//       // Add the new issue directly into the cache so that no refetch is needed
//       queryClient.setQueryData(['issues', projectId], (old = []) => [
//         ...old,
//         res.data.data,
//       ])
//       onClose()
//     },
//   })

  const mutation = useMutation({
    mutationFn: (data) => issuesApi.createIssue(projectId, data),

    onMutate: async (newIssue) => {
        await queryClient.cancelQueries({ queryKey: ['issues', projectId] })
        const previous = queryClient.getQueryData(['issues', projectId])

        const tempId = `temp-${Date.now()}`
        queryClient.setQueryData(['issues', projectId], (old = []) => [
        ...old,
        { ...newIssue, id: tempId, __temp: true, issueNumber: 0, createdAt: new Date().toISOString() }
        ])

        return { previous, tempId }
    },

    onError: (_err, _vars, context) => {
        queryClient.setQueryData(['issues', projectId], context.previous)
    },

    onSuccess: () => onClose(),
    })

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!form.title.trim()) return
        mutation.mutate({
            ...form,
            label: form.label || undefined,
        })
    }

  return (
    // Backdrop - click outside the modal to close
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">New Issue</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              autoFocus required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Short, descriptive title"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              rows={3} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional details…"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Status + Priority row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="BACKLOG">Backlog</option>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p[0] + p.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Label */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
            <select
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">No label</option>
              {LABELS.map((l) => (
                <option key={l} value={l}>{l[0] + l.slice(1).toLowerCase()}</option>
              ))}
            </select>
          </div>

          {/* Error message */}
          {mutation.isError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
              {mutation.error?.response?.data?.message ?? 'Failed to create issue'}
            </p>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">
              Cancel
            </button>
            <button type="submit" disabled={mutation.isPending}
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors">
              {mutation.isPending ? 'Creating…' : 'Create Issue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}