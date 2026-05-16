import prisma from '../config/db.js'
import { ApiError } from '../utils/ApiError.js'
import fs from 'fs/promises'
import path from 'path'

export const createAttachment = async ({ issueId, uploadedBy, file }) => {
  // Build the public URL — the client will use this to display/download the file
  const url = `/uploads/${file.filename}`

  return prisma.attachment.create({
    data: {
      issueId,
      uploadedBy,
      url,
      fileName: file.originalname,   // original name for display
      fileType: file.mimetype,
    },
    include: {
      uploader: { select: { id: true, name: true } },
    },
  })
}

export const listAttachments = async (issueId) => {
  return prisma.attachment.findMany({
    where: { issueId },
    include: {
      uploader: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export const deleteAttachment = async ({ attachmentId, userId, userRole }) => {
  const attachment = await prisma.attachment.findUnique({
    where: { id: attachmentId },
  })

  if (!attachment) throw new ApiError(404, 'Attachment not found')

  const isUploader = attachment.uploadedBy === userId
  const isAdmin    = ['ADMIN', 'OWNER'].includes(userRole)

  if (!isUploader && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to delete this attachment')
  }

  // Delete the physical file from disk first, then the DB record
  // If file is missing on disk, we still delete the DB record (don't block cleanup)
  try {
    const filePath = path.join('uploads', path.basename(attachment.url))
    await fs.unlink(filePath)
  } catch {
    console.warn(`File not found on disk: ${attachment.url} — removing DB record anyway`)
  }

  await prisma.attachment.delete({ where: { id: attachmentId } })
}