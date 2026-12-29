const { validationResult } = require('express-validator')
const jwt = require('jsonwebtoken')
const { metric } = require('@vercel/functions')
const User = require('../models/User')

// ── Helper: sign a JWT ────────────────────────────────────────
const signToken = (userId) =>
  jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })

// ── POST /api/auth/register ───────────────────────────────────
const register = async (req, res, next) => {
  try {
    // Check for validation errors from express-validator
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(422).json({
        success: false,
        message: 'Validation failed',
        errors:  errors.array(),
      })
    }

    const { name, email, password, role } = req.body

    // Check if email is already taken
    const existing = await User.findByEmail(email)
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      })
    }

    // Create user (hashing happens inside User.create)
    const user = await User.create({ name, email, password, role })

    // Sign a token immediately so the user can start using the app
    const token = signToken(user.id)
    metric('auth.register', 1, { outcome: 'success' })

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user,
    })
  } catch (err) {
    metric('auth.register', 1, { outcome: 'error' })
    next(err)
  }
}

// ── POST /api/auth/login ──────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(422).json({
        success: false,
        message: 'Validation failed',
        errors:  errors.array(),
      })
    }

    const { email, password } = req.body

    // Find user — we need the password_hash so fetch the full row
    const userRow = await User.findByEmail(email)
    if (!userRow) {
      // Don't say "email not found" — generic message to prevent enumeration
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      })
    }

    // Compare password against passwordHash
    const isValid = await User.verifyPassword(password, userRow.passwordHash)
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      })
    }

    const token = signToken(userRow._id)

    const user = {
      id:        userRow._id,
      name:      userRow.name,
      email:     userRow.email,
      role:      userRow.role,
      createdAt: userRow.createdAt,
    }

    metric('auth.login', 1, { outcome: 'success' })

    return res.status(200).json({
      success: true,
      token,
      user,
    })
  } catch (err) {
    metric('auth.login', 1, { outcome: 'error' })
    next(err)
  }
}

// ── GET /api/auth/me ──────────────────────────────────────────
// Protected — authMiddleware has already attached req.user
const getMe = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    })
  } catch (err) {
    next(err)
  }
}

module.exports = { register, login, getMe }
