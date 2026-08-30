const express = require('express')
const router  = express.Router()
const { body } = require('express-validator')
const rateLimit = require('express-rate-limit')
const { register, login, getMe } = require('../controllers/authController')
const { authMiddleware } = require('../middleware/authMiddleware')

// Rate-limit auth routes — 20 attempts per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
})

// ── POST /api/auth/register ───────────────────────────────────
router.post(
  '/register',
  authLimiter,
  [
    body('name')
      .trim()
      .notEmpty().withMessage('Name is required.')
      .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters.'),

    body('email')
      .trim()
      .notEmpty().withMessage('Email is required.')
      .isEmail().withMessage('Must be a valid email address.')
      .normalizeEmail(),

    body('password')
      .notEmpty().withMessage('Password is required.')
      .isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),

    body('role')
      .optional()
      .isIn(['admin', 'analyst']).withMessage('Role must be admin or analyst.'),
  ],
  register
)

// ── POST /api/auth/login ──────────────────────────────────────
router.post(
  '/login',
  authLimiter,
  [
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required.')
      .isEmail().withMessage('Must be a valid email address.')
      .normalizeEmail(),

    body('password')
      .notEmpty().withMessage('Password is required.'),
  ],
  login
)

// ── GET /api/auth/me ──────────────────────────────────────────
router.get('/me', authMiddleware, getMe)

module.exports = router
