import { Router } from 'express'
import { z } from 'zod'
import * as commentController from '../controllers/comment.controller.js'
import { authenticate } from '../middlewares/authenticate.js'
import { loadMembership, requireRole, loadIssue } from '../middlewares/rbac.js'
import { validate } from '../middlewares/validate.js'

// /projects/:projectId/issues/:issueNumber/comments
const router = Router({ mergeParams: true })

router.use(authenticate)
router.use(loadMembership)
router.use(loadIssue)         // all comment routes need the parent issue

const bodySchema = z.object({
  body: z.string().min(1).max(5000),
})

router.post('/',
  requireRole('MEMBER'),
  validate(bodySchema),
  commentController.addComment
)

router.patch('/:commentId',
  requireRole('MEMBER'),      //  service enforces ownership
  validate(bodySchema),
  commentController.editComment
)

router.delete('/:commentId',
  requireRole('MEMBER'),      // service allows ADMIN to override
  commentController.deleteComment
)

export default router