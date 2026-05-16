import { Router } from 'express'
import { z } from 'zod'
import * as issueController from '../controllers/issue.controller.js'
import { authenticate } from '../middlewares/authenticate.js'
import { loadMembership, requireRole } from '../middlewares/rbac.js'
import { validate } from '../middlewares/validate.js'

const router = Router({ mergeParams: true })  // need :projectId from parent

router.use(authenticate)
router.use(loadMembership)    // all issue routes need project membership

const statusEnum   = z.enum(['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'])
const priorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
const labelEnum    = z.enum(['BUG', 'FEATURE', 'TASK', 'IMPROVEMENT'])

const createSchema = z.object({
  title:       z.string().min(1).max(255),
  description: z.string().optional(),
  priority:    priorityEnum.optional(),
  label:       labelEnum.optional(),
  assigneeId:  z.string().uuid().optional(),
})

const updateSchema = z.object({
  title:       z.string().min(1).max(255).optional(),
  description: z.string().optional().nullable(),
  status:      statusEnum.optional(),
  priority:    priorityEnum.optional(),
  label:       labelEnum.optional().nullable(),
  assigneeId:  z.string().uuid().optional().nullable(),  // null = unassign
})

// List: any member can see issues
router.get('/',
  requireRole('VIEWER'),
  issueController.listIssues
)

// Create: must be at least a MEMBER (not just a viewer)
router.post('/',
  requireRole('MEMBER'),
  validate(createSchema),
  issueController.createIssue
)

// Get single issue by its number 
router.get('/:issueNumber',
  requireRole('VIEWER'),
  issueController.getIssue
)

// Update: MEMBER can update
router.patch('/:issueNumber',
  requireRole('MEMBER'),
  validate(updateSchema),
  issueController.updateIssue
)

// Delete: ADMIN or above only
router.delete('/:issueNumber',
  requireRole('ADMIN'),
  issueController.deleteIssue
)

export default router