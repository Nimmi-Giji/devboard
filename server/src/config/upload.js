import multer from 'multer'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { ApiError } from '../utils/ApiError.js'

// Where to save files and what to name them
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/')   // relative to where you run from
  },
  filename: (req, file, cb) => {
    // Rename to uuid + original extension: prevents collisions and path traversal attacks
    const ext = path.extname(file.originalname)
    cb(null, `${uuidv4()}${ext}`)
  },
})

// Only allow these MIME types
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/zip',
]

const fileFilter = (req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true)   // accept
  } else {
    cb(new ApiError(400, `File type ${file.mimetype} is not allowed`), false)
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,  // 10 MB max
  },
})