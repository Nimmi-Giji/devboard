import { useState, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useSocket } from '../hooks/useSocket.js'
import * as commentsApi from '../api/comments.js'

const Avatar = ({ name, size = 'md' }) => {
  const s = size === 'sm' ? 'w-6 h-6 text-xs' : 'w-8 h-8 text-sm'
  return (
    <div className={`${s} rounded-full bg-blue-500 flex items-center justify-center
      text-white font-bold shrink-0`}>
      {name?.[0]?.toUpperCase() ?? '?'}
    </div>
  )
}

const formatDate = (iso) => new Date(iso).toLocaleString(undefined, {
  month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
})

export const CommentThread = ({ projectId, issueNumber, issueId, comments = [] }) => {
  const { user }        = useAuth()
  const queryClient     = useQueryClient()
  const cacheKey        = ['issue', projectId, issueNumber]
  const [body, setBody] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editBody, setEditBody]   = useState('')

  // const cached  = queryClient.getQueryData(cacheKey)
  // const comments = cached?.data?.comments ?? initialComments

  // //  Real-time: patch cache when socket fires 
  // useSocket('comment:added', useCallback((comment) => {
  //   if (comment.issueId !== issueId) return
  //   queryClient.setQueryData(cacheKey, (old) => {
  //     if (!old) return old
  //     const already = old.data.comments.some((c) => c.id === comment.id)
  //     if (already) return old
  //     return { ...old, data: { ...old.data, comments: [...old.data.comments, comment] } }
  //   })
  // }, [issueId, queryClient]))

  // useSocket('comment:updated', useCallback((comment) => {
  //   if (comment.issueId !== issueId) return
  //   queryClient.setQueryData(cacheKey, (old) => {
  //     if (!old) return old
  //     return {
  //       ...old, data: {
  //         ...old.data,
  //         comments: old.data.comments.map((c) => c.id === comment.id ? comment : c),
  //       },
  //     }
  //   })
  // }, [issueId, queryClient]))

  // useSocket('comment:deleted', useCallback(({ id, issueId: deletedFrom }) => {
  //   if (deletedFrom !== issueId) return
  //   queryClient.setQueryData(cacheKey, (old) => {
  //     if (!old) return old
  //     return {
  //       ...old, data: {
  //         ...old.data,
  //         comments: old.data.comments.filter((c) => c.id !== id),
  //       },
  //     }
  //   })
  // }, [issueId, queryClient]))

  // Replace the three useSocket blocks at the top of CommentThread:

  useSocket('comment:added', useCallback((comment) => {
    if (comment.issueId !== issueId) return
    queryClient.setQueryData(cacheKey, (old) => {
      if (!old) return old
      const already = old.comments?.some((c) => c.id === comment.id)
      if (already) return old
      return { ...old, comments: [...(old.comments ?? []), comment] }
    })
  }, [issueId, queryClient]))

  useSocket('comment:updated', useCallback((comment) => {
    if (comment.issueId !== issueId) return
    queryClient.setQueryData(cacheKey, (old) => {
      if (!old) return old
      return {
        ...old,
        comments: old.comments?.map((c) => c.id === comment.id ? comment : c) ?? [],
      }
    })
  }, [issueId, queryClient]))

  useSocket('comment:deleted', useCallback(({ id, issueId: deletedFrom }) => {
    if (deletedFrom !== issueId) return
    queryClient.setQueryData(cacheKey, (old) => {
      if (!old) return old
      return {
        ...old,
        comments: old.comments?.filter((c) => c.id !== id) ?? [],
      }
    })
  }, [issueId, queryClient]))

  //  Mutations 
  const addMutation = useMutation({
    mutationFn: () => commentsApi.addComment(projectId, issueNumber, { body }),
    onSuccess: () => setBody(''),
  })

  const editMutation = useMutation({
    mutationFn: ({ commentId, body }) =>
      commentsApi.editComment(projectId, issueNumber, commentId, { body }),
    onSuccess: () => { setEditingId(null); setEditBody('') },
  })

  const deleteMutation = useMutation({
    mutationFn: (commentId) =>
      commentsApi.deleteComment(projectId, issueNumber, commentId),
  })

  const startEdit = (comment) => {
    setEditingId(comment.id)
    setEditBody(comment.body)
  }

  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-700 mb-4">
        Comments ({comments.length})
      </h3>

      {/* Comment list */}
      <div className="space-y-4 mb-6">
        {comments.length === 0 && (
          <p className="text-sm text-gray-400 italic">No comments yet. Be the first.</p>
        )}

        {comments.map((comment) => {
          const isAuthor = comment.author?.id === user?.id

          return (
            <div key={comment.id} className="flex gap-3">
              <Avatar name={comment.author?.name} />

              <div className="flex-1 min-w-0">
                {/* Author + date */}
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="text-sm font-medium text-gray-900">
                    {comment.author?.name}
                  </span>
                  <span className="text-xs text-gray-400">
                    {formatDate(comment.createdAt)}
                  </span>
                  {comment.updatedAt !== comment.createdAt && (
                    <span className="text-xs text-gray-400 italic">(edited)</span>
                  )}
                </div>

                {/* Body or edit form */}
                {editingId === comment.id ? (
                  <div>
                    <textarea
                      autoFocus rows={3} value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      className="w-full border border-blue-400 rounded-lg px-3 py-2 text-sm
                        focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => editMutation.mutate({ commentId: comment.id, body: editBody })}
                        disabled={editMutation.isPending || !editBody.trim()}
                        className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg
                          hover:bg-blue-700 disabled:opacity-50"
                      >
                        {editMutation.isPending ? 'Saving…' : 'Save'}
                      </button>
                      <button onClick={() => setEditingId(null)}
                        className="text-xs text-gray-500 hover:text-gray-700 px-3 py-1.5">
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {comment.body}
                  </p>
                )}

                {/* Actions : only show for author */}
                {isAuthor && editingId !== comment.id && (
                  <div className="flex gap-3 mt-1.5">
                    <button onClick={() => startEdit(comment)}
                      className="text-xs text-gray-400 hover:text-blue-600 transition-colors">
                      Edit
                    </button>
                    <button
                      onClick={() => deleteMutation.mutate(comment.id)}
                      disabled={deleteMutation.isPending}
                      className="text-xs text-gray-400 hover:text-red-600 transition-colors">
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* New comment box */}
      <div className="flex gap-3">
        <Avatar name={user?.name} />
        <div className="flex-1">
          <textarea
            rows={3} value={body} placeholder="Add a comment…"
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                if (body.trim()) addMutation.mutate()
              }
            }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm
              focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-gray-400">Ctrl+Enter to submit</span>
            <button
              onClick={() => addMutation.mutate()}
              disabled={addMutation.isPending || !body.trim()}
              className="text-sm bg-blue-600 text-white px-4 py-1.5 rounded-lg
                hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {addMutation.isPending ? 'Posting…' : 'Comment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}