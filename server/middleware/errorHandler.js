const errorHandler = (err, req, res, next) => {
  // Default to 500
  let statusCode = err.statusCode || err.status || 500
  let message    = err.message    || 'Something went wrong'

  // ── express-validator errors ──────────────────────────────────
  if (err.type === 'validation') {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors:  err.errors,
    })
  }

  // ── Multer file errors ────────────────────────────────────────
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'File is too large. Maximum allowed size is 10 MB.',
    })
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      message: 'Unexpected field name. Use "file" as the form field.',
    })
  }

  // ── PostgreSQL errors ─────────────────────────────────────────
  if (err.code === '23505') {
    // Unique constraint violation
    statusCode = 409
    message = 'A record with that value already exists.'
  }

  if (err.code === '23503') {
    // Foreign key violation
    statusCode = 400
    message = 'Related record does not exist.'
  }

  if (err.code === '22P02') {
    // Invalid input syntax (e.g. bad UUID or integer)
    statusCode = 400
    message = 'Invalid input format.'
  }

  // ── ML service errors (custom tag) ───────────────────────────
  if (err.type === 'ML_SERVICE_ERROR') {
    return res.status(503).json({
      success: false,
      message: err.message || 'ML service is currently unavailable. Try again later.',
    })
  }

  // ── 404 ───────────────────────────────────────────────────────
  if (statusCode === 404) {
    return res.status(404).json({
      success: false,
      message,
    })
  }

  // ── Never expose stack traces or internal details in production ─
  const isProd = process.env.NODE_ENV === 'production'

  if (!isProd) {
    console.error('🔥 Error:', err)
  }

  return res.status(statusCode).json({
    success: false,
    message,
    error: isProd ? null : err.stack,
  })
}

// 404 catch-all for unknown routes
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  })
}

module.exports = { errorHandler, notFound }
