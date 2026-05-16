import { Router } from 'express'
import { z } from 'zod'
import * as authController from '../controllers/auth.controller.js'
import { authenticate } from '../middlewares/authenticate.js'
import { validate } from '../middlewares/validate.js'
import rateLimit from 'express-rate-limit'

const router = Router()

// 5 requests per minute on auth routes
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { success: false, message: 'Too many requests, slow down' },
})

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

router.post('/register', authLimiter, validate(registerSchema), authController.register)
router.post('/login',    authLimiter, validate(loginSchema),    authController.login)
router.post('/refresh',  authController.refresh)
router.post('/logout',   authenticate, authController.logout)
router.get('/me',        authenticate, authController.getMe)

export default router