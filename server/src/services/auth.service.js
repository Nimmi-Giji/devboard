import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import prisma from '../config/db.js'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js'
import { ApiError } from '../utils/ApiError.js'

// Hash a token before storing 
const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex')

export const register = async ({ name, email, password }) => {
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) throw new ApiError(409, 'Email already in use')

  const passwordHash = await bcrypt.hash(password, 12)

  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true, createdAt: true },
  })

  return user
}

export const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) throw new ApiError(401, 'Invalid credentials')

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) throw new ApiError(401, 'Invalid credentials')

  const accessToken = signAccessToken(user.id)
  const refreshToken = signRefreshToken(user.id)

  // Store hashed refresh token in DB
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  })

  const safeUser = { id: user.id, name: user.name, email: user.email }
  return { accessToken, refreshToken, user: safeUser }
}

export const refresh = async (rawRefreshToken) => {
  if (!rawRefreshToken) throw new ApiError(401, 'No refresh token')

  let payload
  try {
    payload = verifyRefreshToken(rawRefreshToken)
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token')
  }

  const tokenHash = hashToken(rawRefreshToken)
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } })

  if (!stored || stored.revoked || stored.expiresAt < new Date()) {
    throw new ApiError(401, 'Refresh token revoked or expired')
  }

  // Rotation: revoke old token, issue new pair
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revoked: true },
  })

  const newAccessToken = signAccessToken(payload.userId)
  const newRefreshToken = signRefreshToken(payload.userId)

  await prisma.refreshToken.create({
    data: {
      userId: payload.userId,
      tokenHash: hashToken(newRefreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  })

  return { accessToken: newAccessToken, refreshToken: newRefreshToken }
}

export const logout = async (rawRefreshToken) => {
  if (!rawRefreshToken) return
  const tokenHash = hashToken(rawRefreshToken)
  await prisma.refreshToken.updateMany({
    where: { tokenHash },
    data: { revoked: true },
  })
}

export const getMe = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true },
  })
  if (!user) throw new ApiError(404, 'User not found')
  return user
}