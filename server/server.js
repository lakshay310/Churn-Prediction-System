require('dotenv').config()

const express    = require('express')
const helmet     = require('helmet')
const cors       = require('cors')
const rateLimit  = require('express-rate-limit')

const connectDB  = require('./config/db')

// ── Route modules ─────────────────────────────────────────────
const authRoutes       = require('./routes/authRoutes')
const customerRoutes   = require('./routes/customerRoutes')
const uploadRoutes     = require('./routes/uploadRoutes')
const predictionRoutes = require('./routes/predictionRoutes')

// ── seedAdmin must come AFTER routes so all Mongoose schemas are registered ──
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

// ── Security headers ──────────────────────────────────────────
app.use(helmet())

// ── CORS ──────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:3001',   // Vite fallback port when 3000 is occupied
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
]

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server (no origin) and whitelisted origins
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(new Error(`CORS: Origin "${origin}" is not allowed.`))
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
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

// ────────────────────────────────────────────────────────────
// Health check
// ────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Churn Prediction API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  })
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
// Start server & connect to MongoDB
// ────────────────────────────────────────────────────────────
connectDB().then(async () => {
  // Seed the default admin account (idempotent — safe to run on every boot)
  await seedAdmin()

  app.listen(PORT, () => {
    console.log('')
    console.log('  🚀  Churn Prediction API')
    console.log(`  📡  Listening on http://localhost:${PORT}`)
    console.log(`  🌿  Environment: ${process.env.NODE_ENV || 'development'}`)
    console.log(`  🔗  Health: http://localhost:${PORT}/api/health`)
    console.log('')
  })
})

module.exports = app  // for testing
