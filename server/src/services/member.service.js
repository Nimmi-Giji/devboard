import prisma from '../config/db.js'
import { ApiError } from '../utils/ApiError.js'
import { ROLE_RANK } from '../config/roles.js'
import { emitToProject } from '../socket/emitter.js'
import * as events from '../socket/events.js'


export const inviteMember = async ({ projectId, email, role, actorRole }) => {
  // Only ADMIN+ can invite, and you can't invite someone to a role >= your own
  if (ROLE_RANK[role] >= ROLE_RANK[actorRole]) {
    throw new ApiError(403, `You cannot assign the ${role} role`)
  }

  const targetUser = await prisma.user.findUnique({ where: { email } })
  if (!targetUser) throw new ApiError(404, 'No user found with that email')

  const existing = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: { projectId, userId: targetUser.id },
    },
  })
  if (existing) throw new ApiError(409, 'User is already a member of this project')

  const membership = await prisma.projectMember.create({
    data: { projectId, userId: targetUser.id, role },
    include: {
      user: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  })
  emitToProject(projectId, events.MEMBER_JOINED, membership)
  return membership
}

export const updateMemberRole = async ({ projectId, memberId, newRole, actorRole }) => {
  const existing = await prisma.projectMember.findUnique({
    where: { id: memberId },
  })

  if (!existing || existing.projectId !== projectId) {
    throw new ApiError(404, 'Member not found in this project')
  }

  // Can't change an OWNER's role (there must always be one)
  if (existing.role === 'OWNER') {
    throw new ApiError(403, 'Cannot change the owner role')
  }

  // Can't promote someone to a role >= your own
  if (ROLE_RANK[newRole] >= ROLE_RANK[actorRole]) {
    throw new ApiError(403, `You cannot assign the ${newRole} role`)
  }

  const updated = await prisma.projectMember.update({
    where: { id: memberId },
    data: { role: newRole },
    include: {
      user: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  })
  emitToProject(projectId, events.MEMBER_ROLE_UPDATED, updated)
  return updated
}

export const removeMember = async ({ projectId, memberId, actorId, actorRole }) => {
  const existing = await prisma.projectMember.findUnique({
    where: { id: memberId },
  })

  if (!existing || existing.projectId !== projectId) {
    throw new ApiError(404, 'Member not found in this project')
  }

  // Can't remove the owner
  if (existing.role === 'OWNER') {
    throw new ApiError(403, 'Cannot remove the project owner')
  }

  // Members can remove themselves (leave project), ADMIN+ can remove others
  const isSelf = existing.userId === actorId
  if (!isSelf && ROLE_RANK[actorRole] < ROLE_RANK['ADMIN']) {
    throw new ApiError(403, 'You do not have permission to remove this member')
  }

  await prisma.projectMember.delete({ where: { id: memberId } })
  emitToProject(projectId, events.MEMBER_REMOVED, {memberId, projectId, userId: existing.userId,})
}

export const listMembers = async (projectId) => {
  return prisma.projectMember.findMany({
    where: { projectId },
    include: {
      user: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
    orderBy: { joinedAt: 'asc' },
  })
}