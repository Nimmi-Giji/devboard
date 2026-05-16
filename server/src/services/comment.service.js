import prisma from '../config/db.js'
import { ApiError } from '../utils/ApiError.js'
import { emitToProject } from '../socket/emitter.js'
import * as events from '../socket/events.js'

const commentInclude = {
  author: { select: { id: true, name: true, avatarUrl: true } },
}

export const addComment = async ({ issueId, authorId, body }) => {
  const comment = await prisma.comment.create({
    data: { issueId, authorId, body },
    include: commentInclude,
  })

  // Fetch the projectId to target the right room.
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    select: { projectId: true },
  })

  emitToProject(issue.projectId, events.COMMENT_ADDED, comment)
  return comment
}

export const editComment = async ({ commentId, userId, body }) => {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
  })

  if (!comment) throw new ApiError(404, 'Comment not found')

  // Content ownership, role doesn't matter
  if (comment.authorId !== userId) {
    throw new ApiError(403, 'You can only edit your own comments')
  }

  const updated = await prisma.comment.update({
    where: { id: commentId },
    data: { body },
    include: commentInclude,
  })

  const issue = await prisma.issue.findUnique({
    where: { id: comment.issueId },
    select: { projectId: true },
  })

  emitToProject(issue.projectId, events.COMMENT_UPDATED, updated)
  return updated
}

export const deleteComment = async ({ commentId, userId, userRole }) => {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
  })

  if (!comment) throw new ApiError(404, 'Comment not found')

  // Author can always delete their own comment
  // ADMIN+ can also delete any comment (moderation)
  const isAuthor = comment.authorId === userId
  const isAdmin  = ['ADMIN', 'OWNER'].includes(userRole)

  if (!isAuthor && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to delete this comment')
  }

  await prisma.comment.delete({ where: { id: commentId } })

  emitToProject(issue.projectId, events.COMMENT_DELETED, {
    id: commentId, issueId: comment.issueId, projectId: issue.projectId,
  })
}