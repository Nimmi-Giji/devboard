import { Router } from 'express'
import { z } from 'zod'
import * as projectController from '../controllers/project.controller.js'
import { authenticate } from '../middlewares/authenticate.js'
import { loadMembership, requireRole, requireOwner } from '../middlewares/rbac.js'
import { validate } from '../middlewares/validate.js'

const router = Router()

// All project routes require a logged-in user
router.use(authenticate)

const createSchema = z.object({
  name:        z.string().min(2).max(100),
  description: z.string().max(500).optional(),
})

const updateSchema = z.object({
  name:        z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
})

// No :projectId param  no RBAC needed 
router.post('/',  validate(createSchema), projectController.createProject)
router.get('/',   projectController.getMyProjects)

// projectId routes - load membership first
router.get(
  '/:projectId',
  loadMembership,
  requireRole('VIEWER'),          // any member can read
  projectController.getProject
)

router.patch(
  '/:projectId',
  loadMembership,
  requireRole('ADMIN'),           // only ADMIN or OWNER can edit
  validate(updateSchema),
  projectController.updateProject
)

router.delete(
  '/:projectId',
  loadMembership,
  requireOwner,                   // only OWNER can delete
  projectController.deleteProject
)

export default router