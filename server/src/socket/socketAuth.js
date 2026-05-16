import { verifyAccessToken } from '../utils/jwt.js'

// The client sends the JWT in socket.handshake.auth.token
export const socketAuth = (socket, next) => {
  const token = socket.handshake.auth?.token

  if (!token) {
    return next(new Error('Authentication required'))
  }

  try {
    const payload = verifyAccessToken(token)
    // Attach user info to the socket object - available in all event handlers
    socket.user = { userId: payload.userId }
    next()
  } catch {
    next(new Error('Invalid or expired token'))
  }
}