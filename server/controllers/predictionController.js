const Customer   = require('../models/Customer')
const Prediction = require('../models/Prediction')
const { callMLService, deriveRiskLevel } = require('../utils/callMLService')

// ── GET /api/predictions ──────────────────────────────────────
const getPredictions = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, risk = '' } = req.query
    const result = await Prediction.findAll({
      page:  parseInt(page, 10),
      limit: parseInt(limit, 10),
      risk,
    })

    return res.status(200).json({
      success: true,
      ...result,
    })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/predictions/:customerId ─────────────────────────
const getPredictionsByCustomer = async (req, res, next) => {
  try {
    const { customerId } = req.params
    const predictions = await Prediction.findByCustomerId(customerId)

    return res.status(200).json({
      success: true,
      predictions,
    })
  } catch (err) {
    next(err)
  }
}

// ── POST /api/predictions/predict ────────────────────────────
// Single prediction — used by the ManualPredictionForm in the frontend
// Accepts raw customer features, forwards to ML service, saves result
const predictSingle = async (req, res, next) => {
  try {
    const features = req.body

    // If a customer_id is provided, try to load from DB first
    let dbCustomerId = null
    if (features.customerId || features.customer_id) {
      const biz = features.customerId || features.customer_id
      // Try to find existing customer by business key
      const { customers } = await Customer.findAll({ search: biz, limit: 1 })
      if (customers.length > 0) {
        dbCustomerId = customers[0].id
      }
    }

    // Call the Python ML service
    const mlResult = await callMLService(features)

    // If we have a customer in the DB, persist the prediction
    let savedPrediction = null
    if (dbCustomerId) {
      savedPrediction = await Prediction.create({
        customerId:       dbCustomerId,
        churnProbability: mlResult.churnProbability,
        prediction:       mlResult.prediction,
        riskLevel:        mlResult.riskLevel,
        modelVersion:     mlResult.modelVersion,
        importantFactors: mlResult.importantFactors,
      })
    }

    return res.status(200).json({
      success: true,
      data: {
        ...mlResult,
        savedPrediction,
      },
    })
  } catch (err) {
    if (err.type === 'ML_SERVICE_ERROR') {
      return res.status(503).json({
        success: false,
        message: err.message,
      })
    }
    next(err)
  }
}

// ── POST /api/predictions/bulk ────────────────────────────────
// Bulk prediction — sends all (or selected) customers to ML service
const bulkPredict = async (req, res, next) => {
  try {
    const { customerIds } = req.body  // optional array of DB ids; if absent → all customers

    let customers
    if (customerIds && Array.isArray(customerIds) && customerIds.length > 0) {
      // Fetch only specified customers
      customers = await Promise.all(customerIds.map(id => Customer.findById(id)))
      customers = customers.filter(Boolean)
    } else {
      // Fetch all customers (no pagination — bulk op)
      const result = await Customer.findAll({ limit: 10000 })
      customers = result.customers
    }

    if (customers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No customers found to predict.',
      })
    }

    const results = []
    const failed  = []

    for (const customer of customers) {
      try {
        const mlResult = await callMLService(customer)
        const saved    = await Prediction.create({
          customerId:       customer.id,
          churnProbability: mlResult.churnProbability,
          prediction:       mlResult.prediction,
          riskLevel:        mlResult.riskLevel,
          modelVersion:     mlResult.modelVersion,
          importantFactors: mlResult.importantFactors,
        })
        results.push({ customerId: customer.id, prediction: saved })
      } catch (err) {
        // Don't abort the whole batch for one customer
        failed.push({ customerId: customer.id, error: err.message })
        if (err.type === 'ML_SERVICE_ERROR') break // ML is down — stop early
      }
    }

    return res.status(200).json({
      success: true,
      message: `Bulk prediction complete. ${results.length} succeeded, ${failed.length} failed.`,
      processed: results.length,
      failed:    failed.length,
      errors:    failed,
    })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/dashboard/stats ──────────────────────────────────
const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await Prediction.getStats()
    return res.status(200).json({
      success: true,
      ...stats,
    })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/dashboard/churn-distribution ────────────────────
const getChurnDistribution = async (req, res, next) => {
  try {
    const data = await Prediction.getChurnDistribution()
    return res.status(200).json({ success: true, data })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/dashboard/risk-distribution ─────────────────────
const getRiskDistribution = async (req, res, next) => {
  try {
    const data = await Prediction.getRiskDistribution()
    return res.status(200).json({ success: true, data })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/dashboard/contracts ─────────────────────────────
const getContractDistribution = async (req, res, next) => {
  try {
    const data = await Prediction.getContractDistribution()
    return res.status(200).json({ success: true, data })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/dashboard/tenure ─────────────────────────────────
const getTenureDistribution = async (req, res, next) => {
  try {
    const data = await Prediction.getTenureDistribution()
    return res.status(200).json({ success: true, data })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/dashboard/churn-trend ───────────────────────────
const getChurnTrend = async (req, res, next) => {
  try {
    const data = await Prediction.getChurnTrend()
    return res.status(200).json({ success: true, data })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/reports ──────────────────────────────────────────
const getReports = async (req, res, next) => {
  try {
    const [stats, trend, contracts, paymentWise] = await Promise.all([
      Prediction.getStats(),
      Prediction.getChurnTrend(),
      Prediction.getContractDistribution(),
      Prediction.getPaymentMethodWiseChurn(),
    ])

    return res.status(200).json({
      success: true,
      totalCustomers:      stats.totalCustomers,
      totalChurned:        stats.totalChurned,
      churnRate:           stats.churnRate,
      overallChurnRate:    stats.overallChurnRate,
      highRisk:            stats.highRisk,
      mediumRisk:          stats.mediumRisk,
      lowRisk:             stats.lowRisk,
      avgChurnProbability: stats.avgChurnProbability,
      revenueAtRisk:       stats.revenueAtRisk,
      trend,
      contracts,
      paymentWise,
    })
  } catch (err) {
    next(err)
  }
}

// ── POST /api/reports/export/csv ──────────────────────────────
const exportCSV = async (req, res, next) => {
  try {
    // Fetch all predictions with customer info
    const { predictions } = await Prediction.findAll({ limit: 100000 })

    const headers = [
      'Customer ID', 'Name', 'Gender', 'Tenure', 'Monthly Charges',
      'Contract', 'Churn Probability', 'Prediction', 'Risk Level', 'Date',
    ]

    const rows = predictions.map(p => [
      p.businessId   || '',
      p.name         || '',
      p.gender       || '',
      p.tenure       || '',
      p.monthlyCharges || '',
      p.contract     || '',
      p.churnProbability,
      p.prediction,
      p.riskLevel,
      p.createdAt ? new Date(p.createdAt).toISOString().split('T')[0] : '',
    ])

    const csvContent = [headers, ...rows]
      .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', `attachment; filename="churn-report-${Date.now()}.csv"`)
    return res.send(csvContent)
  } catch (err) {
    next(err)
  }
}

// ── POST /api/reports/export/pdf ─────────────────────────────
// Basic PDF export — returns a simple HTML-rendered page that the browser can print
// For a proper PDF, install pdfkit or puppeteer in the future
const exportPDF = async (req, res, next) => {
  try {
    const stats = await Prediction.getStats()

    const html = `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Churn Report</title>
<style>
  body { font-family: Arial, sans-serif; padding: 40px; color: #1e293b; }
  h1 { color: #6366f1; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
  th, td { padding: 10px; border: 1px solid #e2e8f0; text-align: left; }
  th { background: #f8fafc; font-weight: 600; }
</style>
</head>
<body>
  <h1>Churn Prediction Report</h1>
  <p>Generated: ${new Date().toLocaleString()}</p>
  <table>
    <tr><th>Metric</th><th>Value</th></tr>
    <tr><td>Total Customers</td><td>${stats.totalCustomers}</td></tr>
    <tr><td>Total Churned</td><td>${stats.totalChurned}</td></tr>
    <tr><td>Churn Rate</td><td>${(stats.churnRate * 100).toFixed(1)}%</td></tr>
    <tr><td>High Risk</td><td>${stats.highRisk}</td></tr>
    <tr><td>Medium Risk</td><td>${stats.mediumRisk}</td></tr>
    <tr><td>Low Risk</td><td>${stats.lowRisk}</td></tr>
    <tr><td>Avg Churn Probability</td><td>${(stats.avgChurnProbability * 100).toFixed(1)}%</td></tr>
    <tr><td>Revenue at Risk</td><td>₹${Number(stats.revenueAtRisk).toLocaleString('en-IN')}</td></tr>
  </table>
</body>
</html>`

    res.setHeader('Content-Type', 'text/html')
    res.setHeader('Content-Disposition', `attachment; filename="churn-report-${Date.now()}.html"`)
    return res.send(html)
  } catch (err) {
    next(err)
  }
}

module.exports = {
  getPredictions,
  getPredictionsByCustomer,
  predictSingle,
  bulkPredict,
  getDashboardStats,
  getChurnDistribution,
  getRiskDistribution,
  getContractDistribution,
  getTenureDistribution,
  getChurnTrend,
  getReports,
  exportCSV,
  exportPDF,
}
