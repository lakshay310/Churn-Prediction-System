const express = require('express')
const router  = express.Router()
const { authMiddleware } = require('../middleware/authMiddleware')
const {
  getPredictions,
  getPredictionsByCustomer,
  predictSingle,
  bulkPredict,
} = require('../controllers/predictionController')

// All prediction routes require auth
router.use(authMiddleware)

// ── GET /api/predictions ──────────────────────────────────────
// Supports: ?page=1&limit=50&risk=HIGH
router.get('/', getPredictions)

// ── POST /api/predictions/predict ────────────────────────────
// Single manual prediction — MUST come before /:customerId
router.post('/predict', predictSingle)

// ── POST /api/predictions/bulk ────────────────────────────────
router.post('/bulk', bulkPredict)

// ── GET /api/predictions/:customerId ─────────────────────────
router.get('/:customerId', getPredictionsByCustomer)

module.exports = router
