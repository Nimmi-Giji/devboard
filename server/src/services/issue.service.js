import prisma from '../config/db.js'
import { ApiError } from '../utils/ApiError.js'
import { nextIssueNumber } from '../utils/issueNumber.js'
import { emitToProject } from '../socket/emitter.js'           // socket.io
import * as events from '../socket/events.js'                  

// Fields we always include when returning an issue
const issueInclude = {
  reporter: { select: { id: true, name: true, avatarUrl: true } },
  assignee: { select: { id: true, name: true, avatarUrl: true } },
  _count:   { select: { comments: true, attachments: true } },
}

// export const createIssue = async ({ projectId, reporterId, title, description, priority, label, assigneeId }) => {
//   return prisma.$transaction(async (tx) => {
//     const issueNumber = await nextIssueNumber(tx, projectId)

//     return tx.issue.create({
//       data: {
//         projectId,
//         reporterId,
//         title,
//         description,
//         priority: priority ?? 'MEDIUM',
//         label,
//         assigneeId,
//         issueNumber,
//         status: 'BACKLOG',
//       },
//       include: issueInclude,
//     })
//   })
// }

export const createIssue = async ({ projectId, reporterId, title, description, priority, label, assigneeId, status }) => {
  const issue = await prisma.$transaction(async (tx) => {
    const issueNumber = await nextIssueNumber(tx, projectId)
    return tx.issue.create({
      data: { projectId, 
              reporterId,
              title,
              description,
              priority: priority ?? 'MEDIUM',
              label,
              assigneeId,
              issueNumber, 
              status: status ?? 'BACKLOG'
            },
      include: issueInclude,
    })
  })

  // Broadcast to everyone viewing this project
  emitToProject(projectId, events.ISSUE_CREATED, issue)        
  return issue
}


export const listIssues = async (projectId, filters) => {
  const {
    status,
    priority,
    label,
    assigneeId,
    page = 1,
    limit = 20,
  } = filters

  const where = {
    projectId,
    // Only add a filter key if the value was actually provided
    ...(status     && { status }),
    ...(priority   && { priority }),
    ...(label      && { label }),
    ...(assigneeId && { assigneeId }),
  }

  // Run count + data fetch in parallel to optimize performance (2 queries instead of 3)
  const [total, issues] = await Promise.all([
    prisma.issue.count({ where }),
    prisma.issue.findMany({
      where,
      include: issueInclude,
      orderBy: [
        { status: 'asc' },          // group by status
        { issueNumber: 'desc' },    // newest first within each status
      ],
      skip:  (page - 1) * limit,
      take:  limit,
    }),
  ])

  return {
    issues,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
    },
  }
}

export const getIssue = async (projectId, issueNumber) => {
  // Look up by the human-readable issueNumber 
  // NOT by the UUID id because that's internal and not known to clients
  const issue = await prisma.issue.findUnique({
    where: { projectId_issueNumber: { projectId, issueNumber } },
    include: {
      ...issueInclude,
      comments: {
        include: {
          author: { select: { id: true, name: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      attachments: {
        include: {
          uploader: { select: { id: true, name: true } },
        },
      },
    },
  })

  if (!issue) throw new ApiError(404, 'Issue not found')
  return issue
}

export const updateIssue = async (projectId, issueNumber, updates) => {
  const issue = await prisma.issue.findUnique({
    where: { projectId_issueNumber: { projectId, issueNumber } },
  })
  if (!issue) throw new ApiError(404, 'Issue not found')

  const updated = await prisma.issue.update({
    where: { id: issue.id },
    data: updates,
    include: issueInclude,
  })

  emitToProject(projectId, events.ISSUE_UPDATED, updated)      
  return updated
}

export const deleteIssue = async (projectId, issueNumber) => {
  const issue = await prisma.issue.findUnique({
    where: { projectId_issueNumber: { projectId, issueNumber } },
  })
  if (!issue) throw new ApiError(404, 'Issue not found')

  await prisma.issue.delete({ where: { id: issue.id } })
  emitToProject(projectId, events.ISSUE_DELETED, {             
    id: issue.id, issueNumber, projectId
  })
}