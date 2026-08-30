const express = require('express')
const router  = express.Router()
const { body } = require('express-validator')
const { authMiddleware } = require('../middleware/authMiddleware')
const {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customerController')

// All customer routes require authentication
router.use(authMiddleware)

// ── GET /api/customers ────────────────────────────────────────
// Supports: ?page=1&limit=20&search=rahul&risk=HIGH&churn=Yes
router.get('/', getCustomers)

// ── GET /api/customers/:id ────────────────────────────────────
router.get('/:id', getCustomerById)

// ── POST /api/customers ───────────────────────────────────────
router.post(
  '/',
  [
    body('customer_id')
      .notEmpty().withMessage('customer_id is required.'),

    body('tenure')
      .optional()
      .isInt({ min: 0 }).withMessage('tenure must be a non-negative integer.'),

    body('monthly_charges')
      .optional()
      .isFloat({ min: 0 }).withMessage('monthly_charges must be a positive number.'),

    body('total_charges')
      .optional()
      .isFloat({ min: 0 }).withMessage('total_charges must be a positive number.'),
  ],
  createCustomer
)

// ── PUT /api/customers/:id ────────────────────────────────────
router.put('/:id', updateCustomer)

// ── DELETE /api/customers/:id ─────────────────────────────────
router.delete('/:id', deleteCustomer)

module.exports = router
