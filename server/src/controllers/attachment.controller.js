import * as attachmentService from '../services/attachment.service.js'

export const uploadAttachment = async (req, res, next) => {
  try {
    // multer has already saved the file and populated req.file
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' })
    }

    const attachment = await attachmentService.createAttachment({
      issueId:    req.issue.id,
      uploadedBy: req.user.userId,
      file:       req.file,
    })

    res.status(201).json({ success: true, data: attachment })
  } catch (err) {
    next(err)
  }
}

export const listAttachments = async (req, res, next) => {
  try {
    const attachments = await attachmentService.listAttachments(req.issue.id)
    res.json({ success: true, data: attachments })
  } catch (err) {
    next(err)
  }
}

export const deleteAttachment = async (req, res, next) => {
  try {
    await attachmentService.deleteAttachment({
      attachmentId: req.params.attachmentId,
      userId:       req.user.userId,
      userRole:     req.membership.role,
    })
    res.json({ success: true, message: 'Attachment deleted' })
  } catch (err) {
    next(err)
  }
}