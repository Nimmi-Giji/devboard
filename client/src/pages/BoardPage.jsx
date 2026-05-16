import { useEffect, useCallback, useState } from 'react'
import { useParams }                         from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { DragDropContext }                    from '@hello-pangea/dnd'
import { useSocketContext }                   from '../contexts/SocketContext.jsx'
import { useSocket }                          from '../hooks/useSocket.js'
import * as issuesApi                         from '../api/issues.js'
import * as projectsApi                       from '../api/projects.js'
import { Navbar }                             from '../components/Navbar.jsx'
import { Column }                             from '../components/Column.jsx'
import { CreateIssueModal } from '../components/CreateIssueModal.jsx'

const STATUSES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']

export const BoardPage = () => {
  const { projectId }  = useParams()
  const queryClient    = useQueryClient()
  const { socket }     = useSocketContext()
  const [onlineUsers, setOnlineUsers] = useState([])
  const [showCreateModal, setShowCreateModal] = useState(false)

  //  Fetch project info 
  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn:  () => projectsApi.getProject(projectId).then((r) => r.data.data),
  })

  //  Fetch all issues for this project 
  const { data: issues = [], isLoading } = useQuery({
    queryKey: ['issues', projectId],
    queryFn:  () => issuesApi.getIssues(projectId, { limit: 100 }).then((r) => r.data.issues),
  })

  // Group issues by status for the columns
  const columns = STATUSES.reduce((acc, status) => {
    acc[status] = issues.filter((i) => i.status === status)
    return acc
  }, {})

  // Join the Socket.IO project room 
  useEffect(() => {
    if (!socket || !projectId) return

    socket.emit('join:project', projectId, (response) => {
      if (response?.error) console.error('Failed to join room:', response.error)
    })

    // Leave when navigating away
    return () => socket.emit('leave:project', projectId)
  }, [socket, projectId])

  // Real-time: update React Query cache when server emits 
  // When an issue is created remotely, add it to the cache
  // useSocket('issue:created', useCallback((newIssue) => {
  //   queryClient.setQueryData(['issues', projectId], (old = []) => [...old, newIssue])
  // }, [queryClient, projectId]))
  useSocket('issue:created', useCallback((newIssue) => {
  queryClient.setQueryData(['issues', projectId], (old = []) => {
      const withoutTemp = old.filter(i => !i.__temp)  // drop optimistic placeholder
      if (withoutTemp.some(i => i.id === newIssue.id)) return withoutTemp  // dedup
      return [...withoutTemp, newIssue]
    })
  }, [queryClient, projectId]))

  // When an issue is updated remotely (e.g. someone else moved a card)
  useSocket('issue:updated', useCallback((updatedIssue) => {
    queryClient.setQueryData(['issues', projectId], (old = []) =>
      old.map((i) => i.id === updatedIssue.id ? updatedIssue : i)
    )
  }, [queryClient, projectId]))

  // When an issue is deleted remotely
  useSocket('issue:deleted', useCallback(({ id }) => {
    queryClient.setQueryData(['issues', projectId], (old = []) =>
      old.filter((i) => i.id !== id)
    )
  }, [queryClient, projectId]))

  // Presence tracking
  useSocket('presence:online',  useCallback((user) => {
    setOnlineUsers((prev) => [...prev.filter((u) => u.userId !== user.userId), user])
  }, []))
  useSocket('presence:offline', useCallback(({ userId }) => {
    setOnlineUsers((prev) => prev.filter((u) => u.userId !== userId))
  }, []))

  // Update issue status mutation 
  const updateIssueMutation = useMutation({
    mutationFn: ({ issueNumber, status }) =>
      issuesApi.updateIssue(projectId, issueNumber, { status }),

    // Optimistic update: update cache immediately before server confirms
    // This makes the drag feel instant
    onMutate: async ({ issueId, status }) => {
      // Cancel any outgoing refetches so they don't overwrite our optimistic update
      await queryClient.cancelQueries({ queryKey: ['issues', projectId] })

      // Snapshot the previous value in case we need to roll back
      const previous = queryClient.getQueryData(['issues', projectId])

      queryClient.setQueryData(['issues', projectId], (old = []) =>
        old.map((i) => i.id === issueId ? { ...i, status } : i)
      )

      return { previous }
    },

    // If the server rejects it, roll back to the snapshot
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(['issues', projectId], context.previous)
    },
  })

  // dand handler
  const onDragEnd = (result) => {
    const { draggableId, destination, source } = result

    // Dropped outside a column or in the same spot
    if (!destination) return
    if (destination.droppableId === source.droppableId &&
        destination.index === source.index) return

    const newStatus  = destination.droppableId   // column id = status name
    const issue      = issues.find((i) => i.id === draggableId)
    if (!issue || issue.status === newStatus) return

    updateIssueMutation.mutate({
      issueId:     issue.id,
      issueNumber: issue.issueNumber,
      status:      newStatus,
    })
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Navbar />

      {/* Board header */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-4">
        <h1 className="font-bold text-gray-900">{project?.name ?? '…'}</h1>

        {/* NEW: Global create button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="ml-2 bg-blue-600 text-white text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
        >
          + New Issue
        </button>

        {onlineUsers.length > 0 && (
          <div className="flex items-center gap-1 ml-auto">
            <span className="text-xs text-gray-400 mr-1">Online:</span>
            {onlineUsers.map((u) => (
              <div key={u.userId}
                className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center text-white text-xs font-bold"
                title={u.name}>
                {u.name?.[0]?.toUpperCase()}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Kanban board */}
      <div className="flex-1 overflow-x-auto p-6">
        {isLoading ? (
          <p className="text-gray-500 text-sm">Loading board…</p>
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="flex gap-4 items-start">
              {STATUSES.map((status) => (
                <Column key={status} status={status} issues={columns[status]} projectId={projectId} />
              ))}
            </div>
          </DragDropContext>
        )}
      </div>
          {showCreateModal && (
        <CreateIssueModal
          projectId={projectId}
          defaultStatus="BACKLOG"
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  )
}