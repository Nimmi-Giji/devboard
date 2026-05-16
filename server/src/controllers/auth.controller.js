import * as authService from '../services/auth.service.js'

const COOKIE_OPTIONS = {
  httpOnly: true,     // JS cannot read - protects against XSS
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
}

export const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body)
    res.status(201).json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
}

export const login = async (req, res, next) => {
  try {
    const { accessToken, refreshToken, user } = await authService.login(req.body)
    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS)
    res.json({ success: true, data: { accessToken, user } })
  } catch (err) {
    next(err)
  }
}

export const refresh = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken
    const { accessToken, refreshToken } = await authService.refresh(token)
    res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS)
    res.json({ success: true, data: { accessToken } })
  } catch (err) {
    next(err)
  }
}

export const logout = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken
    await authService.logout(token)
    res.clearCookie('refreshToken', COOKIE_OPTIONS)
    res.json({ success: true, message: 'Logged out' })
  } catch (err) {
    next(err)
  }
}

export const getMe = async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user.userId)
    res.json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
}  