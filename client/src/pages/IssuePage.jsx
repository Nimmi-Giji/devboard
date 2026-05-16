import { useParams, useNavigate, Link }                    from 'react-router-dom'
import { useQuery, useMutation, useQueryClient }            from '@tanstack/react-query'
import { useState, useCallback, useMemo, useEffect }        from 'react'
import { useSocketContext }  from '../contexts/SocketContext.jsx'
import { useSocket }         from '../hooks/useSocket.js'
import * as issuesApi        from '../api/issues.js'
import * as projectsApi      from '../api/projects.js'
import { Navbar }            from '../components/Navbar.jsx'
import { CommentThread }     from '../components/CommentThread.jsx'
import { InlineEdit }        from '../components/InlineEdit.jsx'
import { StatusBadge, PriorityBadge, LabelBadge } from '../components/StatusBadge.jsx'

const STATUSES   = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']
const LABELS     = ['BUG', 'FEATURE', 'TASK', 'IMPROVEMENT']

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  })

const QuickSelect = ({ value, options, onChange, renderOption }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white
      focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer w-full"
  >
    {options.map((o) => (
      <option key={o} value={o}>
        {renderOption ? renderOption(o) : o}
      </option>
    ))}
  </select>
)

export const IssuePage = () => {
  const { projectId, issueNumber } = useParams()
  const navigate    = useNavigate()
  const queryClient = useQueryClient()

  // Normalise issueNumber to a number for consistent cache keys and comparisons.
  const issueNum = useMemo(() => Number(issueNumber), [issueNumber])

  //  A plain const cacheKey = [...] creates a new array every render,
  const cacheKey = useMemo(
    () => ['issue', projectId, issueNum],
    [projectId, issueNum]
  )

  const { data: issue, isLoading, isError } = useQuery({
    queryKey: cacheKey,
    queryFn:  () =>
      issuesApi.getIssue(projectId, issueNum).then((r) => r.data.data),
  })

  const { data: members = [] } = useQuery({
    queryKey: ['members', projectId],
    queryFn:  () => projectsApi.getMembers(projectId).then((r) => r.data.data),
  })

  const updateMutation = useMutation({
    mutationFn: (updates) => issuesApi.updateIssue(projectId, issueNum, updates),
    onSuccess: (res) => {
      //  MERGE into the existing cache entry instead of overwriting it, so that comments survive
      queryClient.setQueryData(cacheKey, (old) =>
        old ? { ...old, ...res.data.data } : res.data.data
      )
      // Keep the board cache in sync too
      queryClient.setQueryData(['issues', projectId], (old = []) =>
        old.map((i) =>
          i.id === res.data.data.id ? { ...i, ...res.data.data } : i
        )
      )
    },
  })

  //  Delete mutation 
  const deleteMutation = useMutation({
    mutationFn: () => issuesApi.deleteIssue(projectId, issueNum),
    onSuccess: () => {
      queryClient.setQueryData(['issues', projectId], (old = []) =>
        old.filter((i) => i.issueNumber !== issueNum)
      )
      navigate(`/projects/${projectId}/board`)
    },
  })

  // Join the project socket room
  const { socket } = useSocketContext()

  useEffect(() => {
    if (!socket || !projectId) return

    socket.emit('join:project', projectId, (res) => {
      if (res?.error) console.error('Socket room join failed:', res.error)
    })

    return () => socket.emit('leave:project', projectId)
  }, [socket, projectId])

  useSocket(
    'issue:updated',
    useCallback(
      (updated) => {
        if (updated.id !== issue?.id) return
        // Merge so that comments (not present in the socket payload) survive
        queryClient.setQueryData(cacheKey, (old) =>
          old ? { ...old, ...updated } : old
        )
      },
      [issue?.id, queryClient, cacheKey]
    )
  )

  if (isLoading)
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      </div>
    )

  if (isError || !issue)
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-3xl mx-auto px-6 py-12 text-center">
          <p className="text-gray-500 mb-4">Issue not found.</p>
          <Link
            to={`/projects/${projectId}/board`}
            className="text-blue-600 hover:underline text-sm"
          >
            Back to board
          </Link>
        </div>
      </div>
    )

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link to="/projects" className="hover:text-gray-700">
            Projects
          </Link>
          <span>›</span>
          <Link
            to={`/projects/${projectId}/board`}
            className="hover:text-gray-700"
          >
            Board
          </Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">#{issueNum}</span>
        </nav>

        <div className="flex gap-8 items-start">
          {/*  Left: main content*/}
          <div className="flex-1 min-w-0">
            {/* Badges row */}
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <span className="text-xs text-gray-400 font-mono">
                #{issue.issueNumber}
              </span>
              <StatusBadge status={issue.status} />
              <PriorityBadge priority={issue.priority} />
              {issue.label && <LabelBadge label={issue.label} />}
            </div>

            {/* Title  inline editable */}
            <div className="mb-4">
              <InlineEdit
                value={issue.title}
                onSave={(title) => updateMutation.mutate({ title })}
                className="text-2xl font-bold text-gray-900 leading-tight"
                placeholder="Issue title"
              />
            </div>

            {/* Description inline editable */}
            <div className="mb-8">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Description
              </p>
              <InlineEdit
                value={issue.description}
                onSave={(description) => updateMutation.mutate({ description })}
                multiline
                className="text-sm text-gray-700 leading-relaxed"
                placeholder="Add a description…"
              />
            </div>

            {/* Comments : live via socket */}
            <div className="border-t border-gray-200 pt-6">
              <CommentThread
                projectId={projectId}
                issueNumber={issueNum}
                issueId={issue.id}
                comments={issue.comments ?? []}
              />
            </div>
          </div>

          {/*  Right: meta sidebar*/}
          <aside className="w-56 shrink-0 space-y-5">
            {/* Status */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Status
              </p>
              <QuickSelect
                value={issue.status}
                options={STATUSES}
                onChange={(status) => updateMutation.mutate({ status })}
                renderOption={(o) =>
                  o.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
                }
              />
            </div>

            {/* Priority */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Priority
              </p>
              <QuickSelect
                value={issue.priority}
                options={PRIORITIES}
                onChange={(priority) => updateMutation.mutate({ priority })}
                renderOption={(o) => o[0] + o.slice(1).toLowerCase()}
              />
            </div>

            {/* Label */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Label
              </p>
              <select
                value={issue.label ?? ''}
                onChange={(e) =>
                  updateMutation.mutate({ label: e.target.value || null })
                }
                className="text-xs border border-gray-200 rounded-lg px-2 py-1.5
                  bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
              >
                <option value="">No label</option>
                {LABELS.map((l) => (
                  <option key={l} value={l}>
                    {l[0] + l.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Assignee */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Assignee
              </p>
              <select
                value={issue.assignee?.id ?? ''}
                onChange={(e) =>
                  updateMutation.mutate({ assigneeId: e.target.value || null })
                }
                className="text-xs border border-gray-200 rounded-lg px-2 py-1.5
                  bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.name}
                  </option>
                ))}
              </select>
              {issue.assignee && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <div
                    className="w-5 h-5 rounded-full bg-blue-500 flex items-center
                      justify-center text-white text-xs font-bold"
                  >
                    {issue.assignee.name[0].toUpperCase()}
                  </div>
                  <span className="text-xs text-gray-600">
                    {issue.assignee.name}
                  </span>
                </div>
              )}
            </div>

            {/* Reporter */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Reporter
              </p>
              <div className="flex items-center gap-1.5">
                <div
                  className="w-5 h-5 rounded-full bg-gray-400 flex items-center
                    justify-center text-white text-xs font-bold"
                >
                  {issue.reporter?.name?.[0]?.toUpperCase()}
                </div>
                <span className="text-xs text-gray-600">
                  {issue.reporter?.name}
                </span>
              </div>
            </div>

            {/* Dates */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                Created
              </p>
              <p className="text-xs text-gray-600">
                {formatDate(issue.createdAt)}
              </p>
            </div>

            {issue.updatedAt !== issue.createdAt && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                  Updated
                </p>
                <p className="text-xs text-gray-600">
                  {formatDate(issue.updatedAt)}
                </p>
              </div>
            )}

            {/* Danger zone */}
            <div className="pt-4 border-t border-gray-200">
              <button
                onClick={() => {
                  if (
                    confirm(
                      `Delete issue #${issueNum}? This cannot be undone.`
                    )
                  ) {
                    deleteMutation.mutate()
                  }
                }}
                disabled={deleteMutation.isPending}
                className="w-full text-xs text-red-500 hover:text-red-700
                  hover:bg-red-50 border border-red-200 rounded-lg px-3 py-2
                  transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting…' : 'Delete issue'}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}