import prisma from '../config/db.js'
import { ApiError } from '../utils/ApiError.js'
import { ROLE_RANK } from '../config/roles.js'

// Attaches req.membership = { id, role, projectId, userId }
// Must come AFTER authenticate - needs req.user.userId
// Must be used on routes that have :projectId in the path
export const loadMembership = async (req, res, next) => {
  try {
    const { projectId } = req.params

    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: req.user.userId,
        },
      },
    })

    if (!membership) {
      return next(new ApiError(403, 'You are not a member of this project'))
    }

    req.membership = membership
    next()
  } catch (err) {
    next(err)
  }
}

// Factory: requireRole('MEMBER') returns middleware that checks rank >= MEMBER
// Use it like: router.get('/', authenticate, loadMembership, requireRole('MEMBER'), handler)
export const requireRole = (minimumRole) => (req, res, next) => {
  const userRank = ROLE_RANK[req.membership?.role]
  const requiredRank = ROLE_RANK[minimumRole]

  if (!userRank || userRank < requiredRank) {
    return next(new ApiError(403, `Requires ${minimumRole} role or higher`))
  }

  next()
}

// Stricter: only the project OWNER passes
export const requireOwner = (req, res, next) => {
  if (req.membership?.role !== 'OWNER') {
    return next(new ApiError(403, 'Only the project owner can do this'))
  }
  next()
}

// Loads the issue by :issueNumber and attaches it to req.issue
// Use on routes nested under /:projectId/issues/:issueNumber
export const loadIssue = async (req, res, next) => {
  try {
    const issue = await prisma.issue.findUnique({
      where: {
        projectId_issueNumber: {
          projectId:   req.params.projectId,
          issueNumber: parseInt(req.params.issueNumber, 10),
        },
      },
    })

    if (!issue) return next(new ApiError(404, 'Issue not found'))

    req.issue = issue
    next()
  } catch (err) {
    next(err)
  }
}