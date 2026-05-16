import { useState, useCallback } from 'react'
import { useParams, Link }       from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth }         from '../contexts/AuthContext.jsx'
import { useSocket }       from '../hooks/useSocket.js'
import * as projectsApi    from '../api/projects.js'
import { Navbar }          from '../components/Navbar.jsx'

const ROLE_RANK = { VIEWER: 1, MEMBER: 2, ADMIN: 3, OWNER: 4 }

const ROLE_STYLES = {
  OWNER:  'bg-yellow-100 text-yellow-800',
  ADMIN:  'bg-purple-100 text-purple-700',
  MEMBER: 'bg-blue-100 text-blue-700',
  VIEWER: 'bg-gray-100 text-gray-600',
}

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, {
  year: 'numeric', month: 'short', day: 'numeric',
})

export const MembersPage = () => {
  const { projectId }  = useParams()
  const { user }       = useAuth()
  const queryClient    = useQueryClient()
  const cacheKey       = ['members', projectId]

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole,  setInviteRole]  = useState('MEMBER')
  const [inviteError, setInviteError] = useState('')

  //  Fetch members 
  const { data: members = [], isLoading } = useQuery({
    queryKey: cacheKey,
    queryFn:  () => projectsApi.getMembers(projectId).then((r) => r.data.data),
  })

  // My own membership (to know what actions I can take)
  const myMembership = members.find((m) => m.user.id === user?.id)
  const myRole       = myMembership?.role ?? 'VIEWER'
  const myRank       = ROLE_RANK[myRole]
  const canManage    = myRank >= ROLE_RANK.ADMIN

  // Real-time updates 
  useSocket('member:joined', useCallback((membership) => {
    queryClient.setQueryData(cacheKey, (old = []) => {
      if (old.some((m) => m.id === membership.id)) return old
      return [...old, membership]
    })
  }, [queryClient, projectId]))

  useSocket('member:removed', useCallback(({ memberId }) => {
    queryClient.setQueryData(cacheKey, (old = []) =>
      old.filter((m) => m.id !== memberId)
    )
  }, [queryClient, projectId]))

  useSocket('member:roleUpdated', useCallback((updated) => {
    queryClient.setQueryData(cacheKey, (old = []) =>
      old.map((m) => m.id === updated.id ? updated : m)
    )
  }, [queryClient, projectId]))

  //  Invite mutation 
  const inviteMutation = useMutation({
    mutationFn: () => projectsApi.inviteMember(projectId, { email: inviteEmail, role: inviteRole }),
    onSuccess: () => {
      setInviteEmail('')
      setInviteError('')
    },
    onError: (err) => {
      setInviteError(err.response?.data?.message ?? 'Failed to invite member')
    },
  })

  //  Change role mutation 
  const changeRoleMutation = useMutation({
    mutationFn: ({ memberId, role }) =>
      projectsApi.inviteMember(projectId, { memberId, role }),   // placeholder — see note below
  })

  // Remove mutation 
  const removeMutation = useMutation({
    mutationFn: (memberId) => projectsApi.removeMember(projectId, memberId),
    onSuccess: (_, memberId) => {
      queryClient.setQueryData(cacheKey, (old = []) =>
        old.filter((m) => m.id !== memberId)
      )
    },
  })

  const handleInvite = (e) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    inviteMutation.mutate()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-3xl mx-auto px-6 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <Link to="/projects" className="hover:text-gray-700">Projects</Link>
          <span>›</span>
          <Link to={`/projects/${projectId}/board`} className="hover:text-gray-700">Board</Link>
          <span>›</span>
          <span className="text-gray-900 font-medium">Members</span>
        </nav>

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">
            Members <span className="text-gray-400 font-normal text-lg">({members.length})</span>
          </h1>
        </div>

        {/* Invite form (ADMIN+ only)*/}
        {canManage && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Invite member</h2>
            <form onSubmit={handleInvite} className="flex gap-2 flex-wrap">
              <input
                type="email" required placeholder="Email address"
                value={inviteEmail}
                onChange={(e) => { setInviteEmail(e.target.value); setInviteError('') }}
                className="flex-1 min-w-48 border border-gray-300 rounded-lg px-3 py-2 text-sm
                  focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white
                  focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {/* Can only invite up to roles below your own rank */}
                {['VIEWER','MEMBER','ADMIN'].filter((r) => ROLE_RANK[r] < myRank).map((r) => (
                  <option key={r} value={r}>{r[0] + r.slice(1).toLowerCase()}</option>
                ))}
              </select>
              <button
                type="submit" disabled={inviteMutation.isPending}
                className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg
                  hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {inviteMutation.isPending ? 'Inviting…' : 'Send invite'}
              </button>
            </form>
            {inviteError && (
              <p className="text-xs text-red-600 mt-2">{inviteError}</p>
            )}
            {inviteMutation.isSuccess && (
              <p className="text-xs text-green-600 mt-2">✓ Member invited successfully</p>
            )}
          </div>
        )}

        {/*  Member list */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto" />
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left text-xs font-semibold text-gray-500 px-5 py-3">Member</th>
                  <th className="text-left text-xs font-semibold text-gray-500 px-5 py-3">Role</th>
                  <th className="text-left text-xs font-semibold text-gray-500 px-5 py-3 hidden sm:table-cell">Joined</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {members.map((m) => {
                  const isMe      = m.user.id === user?.id
                  const isOwner   = m.role === 'OWNER'
                  const theirRank = ROLE_RANK[m.role]
                  // Can manage this member if: their rank < my rank (can't touch equals or superiors)
                  const canEditThis = canManage && theirRank < myRank

                  return (
                    <tr key={m.id} className={`hover:bg-gray-50 transition-colors ${isMe ? 'bg-blue-50/30' : ''}`}>
                      {/* Member info */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center
                            text-white text-sm font-bold shrink-0">
                            {m.user.name[0].toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900 flex items-center gap-1.5">
                              {m.user.name}
                              {isMe && <span className="text-xs text-blue-600 font-normal">(you)</span>}
                            </div>
                            <div className="text-xs text-gray-500">{m.user.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Role — dropdown if you can edit, badge if not */}
                      <td className="px-5 py-4">
                        {canEditThis ? (
                          <select
                            value={m.role}
                            onChange={(e) => {
                              if (!confirm(`Change ${m.user.name}'s role to ${e.target.value}?`)) return
                                // Patch endpoint?
                              // changeRoleMutation.mutate({ memberId: m.id, role: e.target.value })
                              alert('Role update: wire up PATCH /members/:id — see note in code')
                            }}
                            className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white
                              focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {['VIEWER','MEMBER','ADMIN']
                              .filter((r) => ROLE_RANK[r] < myRank)
                              .map((r) => (
                                <option key={r} value={r}>{r[0] + r.slice(1).toLowerCase()}</option>
                              ))}
                          </select>
                        ) : (
                          <span className={`text-xs font-medium px-2 py-1 rounded-full ${ROLE_STYLES[m.role]}`}>
                            {m.role[0] + m.role.slice(1).toLowerCase()}
                          </span>
                        )}
                      </td>

                      {/* Joined date */}
                      <td className="px-5 py-4 hidden sm:table-cell">
                        <span className="text-xs text-gray-500">{formatDate(m.joinedAt)}</span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        {/* Can remove if: can edit them, OR it's yourself (leave) */}
                        {(canEditThis || isMe) && !isOwner && (
                          <button
                            onClick={() => {
                              const msg = isMe
                                ? 'Leave this project? You will lose access.'
                                : `Remove ${m.user.name} from this project?`
                              if (!confirm(msg)) return
                              removeMutation.mutate(m.id)
                            }}
                            disabled={removeMutation.isPending}
                            className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50
                              px-2 py-1 rounded transition-colors disabled:opacity-50"
                          >
                            {isMe ? 'Leave' : 'Remove'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Role legend */}
        <div className="mt-4 flex flex-wrap gap-3">
          {Object.entries(ROLE_STYLES).map(([role, style]) => (
            <div key={role} className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className={`px-2 py-0.5 rounded-full ${style}`}>
                {role[0] + role.slice(1).toLowerCase()}
              </span>
            </div>
          ))}
          <span className="text-xs text-gray-400">— OWNER › ADMIN › MEMBER › VIEWER</span>
        </div>
      </div>
    </div>
  )
}