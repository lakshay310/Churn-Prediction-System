const jwt = require('jsonwebtoken')
const User = require('../models/User')

const authMiddleware = async (req, res, next) => {
  try {
    // 1. Read the token from the standard or proxy-safe auth header.
    const authHeader = req.headers.authorization
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : null
    const alternateToken = req.headers['x-auth-token']
    const token =
      bearerToken ||
      (typeof alternateToken === 'string' ? alternateToken.trim() : null)

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      })
    }

    // 2. Verify the token
    let decoded
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Token expired. Please log in again.',
        })
      }
      return res.status(401).json({
        success: false,
        message: 'Invalid token.',
      })
    }

    // 3. Check the user still exists in the database
    const user = await User.findById(decoded.id)
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists.',
      })
    }

    // 4. Attach user to the request object
    req.user = user
    next()
  } catch (err) {
    next(err)
  }
}

// Optional: role-based guard — usage: requireRole('admin')
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. You do not have permission to perform this action.',
    })
  }
  next()
}

module.exports = { authMiddleware, requireRole }
