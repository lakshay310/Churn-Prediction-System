require('dotenv').config()

const express    = require('express')
const helmet     = require('helmet')
const cors       = require('cors')
const rateLimit  = require('express-rate-limit')

const { connectDB, getDbStatus } = require('./config/db')

// ── Route modules ─────────────────────────────────────────────
const authRoutes       = require('./routes/authRoutes')
const customerRoutes   = require('./routes/customerRoutes')
const uploadRoutes     = require('./routes/uploadRoutes')
const predictionRoutes = require('./routes/predictionRoutes')

const seedAdmin  = require('./config/seedAdmin')

// ── Prediction / dashboard / report controllers ───────────────
const {
  getDashboardStats,
  getChurnDistribution,
  getRiskDistribution,
  getContractDistribution,
  getTenureDistribution,
  getChurnTrend,
  getReports,
  exportCSV,
  exportPDF,
} = require('./controllers/predictionController')
const { authMiddleware } = require('./middleware/authMiddleware')

// ── Error handlers ────────────────────────────────────────────
const { errorHandler, notFound } = require('./middleware/errorHandler')

const app = express()
const PORT = process.env.PORT || 5000

// Trust Vercel / reverse proxy headers so rate limiting & host resolution work cleanly
app.set('trust proxy', 1)

// ── Security headers ──────────────────────────────────────────
app.use(helmet())

// ── CORS ──────────────────────────────────────────────────────
const staticAllowedOrigins = new Set(
  [
    process.env.CLIENT_URL,
    process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
    process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
    process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
    'http://localhost:5173',
    'http://localhost:3000',
    'http://localhost:3001',   // Vite fallback port when 3000 is occupied
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
  ].filter(Boolean)
)

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin
    const host = req.headers['x-forwarded-host'] || req.headers.host
    const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim()
    const sameOrigin = host ? `${proto}://${host}` : null

    if (!origin || staticAllowedOrigins.has(origin) || (sameOrigin && origin === sameOrigin)) {
      callback(null, {
        origin: true,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Auth-Token'],
      })
    } else {
      callback(new Error(`CORS: Origin "${origin}" is not allowed.`))
    }
  })
)

// ── Global rate limiter — 200 req/15min per IP ────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please slow down.',
  },
})
app.use(globalLimiter)

// ── Body parsers ──────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

// ── Lazy DB initialization for serverless & Fluid Compute ──────
let seedPromise = null

async function ensureDatabaseReady() {
  await connectDB()
  if (!seedPromise) {
    seedPromise = seedAdmin().catch((err) => {
      seedPromise = null
      throw err
    })
  }
  await seedPromise
}

// ────────────────────────────────────────────────────────────
// Health check
// ────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Churn Prediction API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    database: 'postgresql',
    dbConnected: getDbStatus(),
    mlServiceConfigured: Boolean(process.env.ML_SERVICE_URL),
  })
})

app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next()
  try {
    await ensureDatabaseReady()
    next()
  } catch (err) {
    res.status(503).json({
      success: false,
      message: 'Database connection unavailable. Verify DATABASE_URL configuration.',
    })
  }
})

// ────────────────────────────────────────────────────────────
// Core routes
// ────────────────────────────────────────────────────────────
app.use('/api/auth',        authRoutes)
app.use('/api/customers',   customerRoutes)
app.use('/api/upload',      uploadRoutes)
app.use('/api/predictions', predictionRoutes)

// ────────────────────────────────────────────────────────────
// Dashboard routes
// ────────────────────────────────────────────────────────────
app.get('/api/dashboard/stats',              authMiddleware, getDashboardStats)
app.get('/api/dashboard/churn-distribution', authMiddleware, getChurnDistribution)
app.get('/api/dashboard/risk-distribution',  authMiddleware, getRiskDistribution)
app.get('/api/dashboard/contracts',          authMiddleware, getContractDistribution)
app.get('/api/dashboard/tenure',             authMiddleware, getTenureDistribution)
app.get('/api/dashboard/churn-trend',        authMiddleware, getChurnTrend)

// ────────────────────────────────────────────────────────────
// Reports routes
// ────────────────────────────────────────────────────────────
app.get('/api/reports',            authMiddleware, getReports)
app.post('/api/reports/export/csv', authMiddleware, exportCSV)
app.post('/api/reports/export/pdf', authMiddleware, exportPDF)

// ────────────────────────────────────────────────────────────
// 404 + error handler (must be LAST)
// ────────────────────────────────────────────────────────────
app.use(notFound)
app.use(errorHandler)

// ────────────────────────────────────────────────────────────
// Start local HTTP server only when executed directly
// ────────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log('')
    console.log('  🚀  Churn Prediction API')
    console.log(`  📡  Listening on http://localhost:${PORT}`)
    console.log(`  🌿  Environment: ${process.env.NODE_ENV || 'development'}`)
    console.log(`  🔗  Health: http://localhost:${PORT}/api/health`)
    console.log('')
  })

  ensureDatabaseReady().catch((err) => {
    console.error(
      `  ⚠️   PostgreSQL initialization failed (${err.code || err.message || 'unknown error'}). ` +
      'The API is available; database-backed routes will return 503 until the database is reachable.'
    )
  })
}

module.exports = app  // for Vercel Functions & testing
