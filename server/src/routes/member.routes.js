import { Router } from 'express'
import { z } from 'zod'
import * as memberController from '../controllers/member.controller.js'
import { authenticate } from '../middlewares/authenticate.js'
import { loadMembership, requireRole } from '../middlewares/rbac.js'
import { validate } from '../middlewares/validate.js'

// mergeParams: true lets this router see :projectId from the parent router
const router = Router({ mergeParams: true })

router.use(authenticate)
router.use(loadMembership)    // every member route needs project membership

const inviteSchema = z.object({
  email: z.string().email(),
  role:  z.enum(['ADMIN', 'MEMBER', 'VIEWER']),  // can't invite someone as OWNER
})

const updateRoleSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER', 'VIEWER']),
})

router.get('/', memberController.listMembers)
router.post('/', requireRole('ADMIN'), validate(inviteSchema), memberController.inviteMember)
router.patch('/:memberId', requireRole('ADMIN'), validate(updateRoleSchema), memberController.updateMemberRole)
router.delete('/:memberId', requireRole('MEMBER'), memberController.removeMember)

export default router