const { validationResult } = require('express-validator')
const mongoose = require('mongoose')
const Customer = require('../models/Customer')

// ── GET /api/customers ────────────────────────────────────────
const getCustomers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search = '', risk = '', churn = '' } = req.query

    const { customers, total } = await Customer.findAll({
      page:   parseInt(page, 10),
      limit:  parseInt(limit, 10),
      search,
      risk,
      churn,
    })

    const parsedLimit = parseInt(limit, 10)
    const parsedPage  = parseInt(page, 10)

    return res.status(200).json({
      success: true,
      customers,
      pagination: {
        page:       parsedPage,
        limit:      parsedLimit,
        total,
        totalPages: Math.ceil(total / parsedLimit),
      },
    })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/customers/:id ────────────────────────────────────
const getCustomerById = async (req, res, next) => {
  try {
    const { id } = req.params

    // Guard: if the id looks like a MongoDB ObjectId but is invalid, return 404 immediately
    // This avoids a CastError 500 from Mongoose for strings like "manual-1234567890"
    // Note: Customer.findById already uses isValid() internally, but the controller
    // also passes through next(err) for unexpected errors — so we guard here explicitly.
    const looksLikeObjectId = /^[a-fA-F0-9]{24}$/.test(id)
    if (looksLikeObjectId && !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        message: `Customer with id ${id} not found.`,
      })
    }

    const customer = await Customer.findById(id)

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: `Customer with id ${id} not found.`,
      })
    }

    return res.status(200).json({
      success: true,
      data: customer,
    })
  } catch (err) {
    next(err)
  }
}

// ── POST /api/customers ───────────────────────────────────────
const createCustomer = async (req, res, next) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(422).json({
        success: false,
        message: 'Validation failed',
        errors:  errors.array(),
      })
    }

    const customer = await Customer.create(req.body)
    return res.status(201).json({
      success: true,
      message: 'Customer created successfully.',
      data: customer,
    })
  } catch (err) {
    // Duplicate customerId → MongoDB unique index violation (code 11000)
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A customer with this customer_id already exists.',
      })
    }
    next(err)
  }
}

// ── PUT /api/customers/:id ────────────────────────────────────
const updateCustomer = async (req, res, next) => {
  try {
    const { id } = req.params
    const customer = await Customer.update(id, req.body)

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: `Customer with id ${id} not found.`,
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Customer updated successfully.',
      data: customer,
    })
  } catch (err) {
    next(err)
  }
}

// ── DELETE /api/customers/:id ─────────────────────────────────
const deleteCustomer = async (req, res, next) => {
  try {
    const { id } = req.params
    const deleted = await Customer.delete(id)

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: `Customer with id ${id} not found.`,
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Customer deleted successfully.',
    })
  } catch (err) {
    next(err)
  }
}

module.exports = {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
}
