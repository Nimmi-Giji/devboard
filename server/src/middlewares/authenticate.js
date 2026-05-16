import { verifyAccessToken } from '../utils/jwt.js'
import { ApiError } from '../utils/ApiError.js'

export const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return next(new ApiError(401, 'No token provided'))
  }

  const token = authHeader.split(' ')[1]
  try {
    req.user = verifyAccessToken(token)  // attaches { userId } to req
    next()
  } catch {
    next(new ApiError(401, 'Invalid or expired token'))
  }
}