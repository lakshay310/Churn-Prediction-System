const csv      = require('csv-parser')
const { Readable } = require('stream')
const { waitUntil, metric } = require('@vercel/functions')
const Customer = require('../models/Customer')
const Prediction = require('../models/Prediction')
const { callMLService, customerToMLPayload } = require('../utils/callMLService')

// Expected required headers in any CSV column mapping
const REQUIRED_HEADERS = ['customer_id', 'customerid']

// Field mapping: CSV header (normalized) → Customer schema field (camelCase)
const HEADER_MAP = {
  customerid:       'customerId',
  customer_id:      'customerId',
  gender:           'gender',
  seniorcitizen:    'seniorCitizen',
  senior_citizen:   'seniorCitizen',
  partner:          'partner',
  dependents:       'dependents',
  tenure:           'tenure',
  phoneservice:     'phoneService',
  phone_service:    'phoneService',
  multiplelines:    'multipleLines',
  multiple_lines:   'multipleLines',
  internetservice:  'internetService',
  internet_service: 'internetService',
  onlinesecurity:   'onlineSecurity',
  online_security:  'onlineSecurity',
  onlinebackup:     'onlineBackup',
  online_backup:    'onlineBackup',
  deviceprotection: 'deviceProtection',
  device_protection:'deviceProtection',
  techsupport:      'techSupport',
  tech_support:     'techSupport',
  streamingtv:      'streamingTv',
  streaming_tv:     'streamingTv',
  streamingmovies:  'streamingMovies',
  streaming_movies: 'streamingMovies',
  contract:         'contract',
  paperlessbilling: 'paperlessBilling',
  paperless_billing:'paperlessBilling',
  paymentmethod:    'paymentMethod',
  payment_method:   'paymentMethod',
  monthlycharges:   'monthlyCharges',
  monthly_charges:  'monthlyCharges',
  totalcharges:     'totalCharges',
  total_charges:    'totalCharges',
}

// ── POST /api/upload ──────────────────────────────────────────
const uploadCSV = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded. Send a CSV file in the "file" field.',
      })
    }

    const originalName = req.file.originalname || ''
    if (!originalName.toLowerCase().endsWith('.csv')) {
      return res.status(400).json({
        success: false,
        message: 'Only CSV files are accepted.',
      })
    }

    const rows = await parseCSVBuffer(req.file.buffer)

    if (rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'CSV file is empty or has no data rows.',
      })
    }

    // Validate that at least one recognised ID column is present
    const firstRowKeys = Object.keys(rows[0]).map(k => k.toLowerCase().replace(/\s/g, '_'))
    const hasId = REQUIRED_HEADERS.some(h => firstRowKeys.includes(h))
    if (!hasId) {
      return res.status(400).json({
        success: false,
        message: 'Missing required CSV column: CustomerID or customer_id',
      })
    }

    let inserted = 0
    let skipped  = 0
    const errors = []
    const upsertedCustomers = []

    for (let i = 0; i < rows.length; i++) {
      const rawRow = rows[i]
      const rowNum = i + 2  // +2 because row 1 is headers

      try {
        const data = normalizeRow(rawRow)

        if (!data.customerId) {
          skipped++
          errors.push({ row: rowNum, error: 'Missing customerId — skipped.' })
          continue
        }

        const { customer, isNew } = await Customer.upsertByCustomerId(data)
        upsertedCustomers.push(customer)
        if (isNew) inserted++
        else skipped++  // updated existing
      } catch (rowErr) {
        skipped++
        errors.push({ row: rowNum, error: rowErr.message })
      }
    }

    const response = {
      success:  true,
      message:  'CSV uploaded and processed successfully.',
      total:    rows.length,
      inserted,
      skipped,
      errors:   errors.slice(0, 20),
    }

    // ── Auto-run ML predictions for uploaded customers ──
    // waitUntil keeps the Vercel Function alive after responding so background scoring finishes.
    if (upsertedCustomers.length > 0) {
      const scoreUploadedCustomers = async () => {
        try {
          for (const customer of upsertedCustomers) {
            try {
              const mlPayload = customerToMLPayload(customer)
              const mlResult  = await callMLService(mlPayload)
              await Prediction.create({
                customerId:              customer.id,
                churnProbability:        mlResult.churnProbability,
                prediction:              mlResult.prediction,
                riskLevel:               mlResult.riskLevel,
                modelVersion:            mlResult.modelVersion,
                importantFactors:        mlResult.importantFactors,
                retentionRecommendation: mlResult.retentionRecommendation || null,
              })
            } catch (_) {
              // Ignore per-customer errors in background job
            }
          }
        } catch (bgErr) {
          console.error('[upload] Background ML prediction error:', bgErr.message)
        }
      }

      waitUntil(scoreUploadedCustomers())
    }

    metric('upload.csv', 1, { outcome: 'success' })
    metric('upload.rows_inserted', inserted)

    return res.status(200).json(response)
  } catch (err) {
    metric('upload.csv', 1, { outcome: 'error' })
    next(err)
  }
}

// ── Helpers ───────────────────────────────────────────────────

function parseCSVBuffer(buffer) {
  return new Promise((resolve, reject) => {
    const rows   = []
    const stream = Readable.from(buffer.toString('utf-8'))
    stream
      .pipe(csv({ trim: true, skipComments: true }))
      .on('data', (row) => rows.push(row))
      .on('end',  () => resolve(rows))
      .on('error', reject)
  })
}

/**
 * Normalise a raw CSV row:
 * - Maps headers using HEADER_MAP
 * - Coerces types to match PostgreSQL schema (camelCase, numbers, booleans)
 */
function normalizeRow(raw) {
  const out = {}

  for (const [key, value] of Object.entries(raw)) {
    const normalKey  = key.toLowerCase().trim().replace(/\s+/g, '_')
    const schemaKey  = HEADER_MAP[normalKey]
    if (!schemaKey) continue  // unknown column

    const trimmed = (value || '').toString().trim()

    switch (schemaKey) {
      case 'tenure':
        out[schemaKey] = trimmed === '' ? null : (parseInt(trimmed, 10) || null)
        break

      case 'monthlyCharges':
      case 'totalCharges':
        out[schemaKey] = trimmed === '' ? null : (parseFloat(trimmed) || null)
        break

      case 'seniorCitizen':
        out[schemaKey] = ['1', 'yes', 'true'].includes(trimmed.toLowerCase())
        break

      default:
        out[schemaKey] = trimmed || null
    }
  }

  return out
}

module.exports = { uploadCSV }
