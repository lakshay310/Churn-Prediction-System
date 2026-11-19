const express = require('express')
const router  = express.Router()
const { authMiddleware } = require('../middleware/authMiddleware')
const {
  getPredictions,
  getPredictionsByCustomer,
  predictSingle,
  bulkPredict,
  recordRetentionAction,
  recalculatePrediction,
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

// ── POST /api/predictions/recalculate/:customerId ────────────
router.post('/recalculate/:customerId', recalculatePrediction)

// ── POST /api/predictions/:id/retention-action ───────────────
router.post('/:id/retention-action', recordRetentionAction)

// ── GET /api/predictions/:customerId ─────────────────────────
router.get('/:customerId', getPredictionsByCustomer)

module.exports = router
