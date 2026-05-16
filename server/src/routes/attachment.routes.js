import { Router } from 'express'
import * as attachmentController from '../controllers/attachment.controller.js'
import { authenticate } from '../middlewares/authenticate.js'
import { loadMembership, requireRole, loadIssue } from '../middlewares/rbac.js'
import { upload } from '../config/upload.js'

const router = Router({ mergeParams: true })

router.use(authenticate)
router.use(loadMembership)
router.use(loadIssue)

router.get('/',
  requireRole('VIEWER'),
  attachmentController.listAttachments
)

// upload.single('file') is multer middleware: it reads the multipart body, saves the file, and populates req.file before handler runs
router.post('/',
  requireRole('MEMBER'),
  upload.single('file'),
  attachmentController.uploadAttachment
)

router.delete('/:attachmentId',
  requireRole('MEMBER'),
  attachmentController.deleteAttachment
)

export default router