const axios = require('axios')
const { metric } = require('@vercel/functions')

const getMLServiceUrl = () =>
  (process.env.ML_SERVICE_URL || 'http://localhost:8000').replace(/\/+$/, '')

const ML_TIMEOUT_MS = 30000  // 30 seconds (accommodates serverless cold starts)

/**
 * Send a customer's features to the Python ML service and get a prediction back.
 *
 * @param {object} customerData  — The customer fields (snake_case, ML API format)
 * @returns {object}             — { prediction, churnProbability, riskLevel, importantFactors, modelVersion }
 *
 * Handles every possible failure gracefully so the Node server never crashes
 * when the Python service is offline.
 */
const callMLService = async (customerData) => {
  const mlServiceUrl = getMLServiceUrl()
  const startedAt = performance.now()
  try {
    const response = await axios.post(
      `${mlServiceUrl}/predict`,
      { customer: customerData },
      {
        timeout: ML_TIMEOUT_MS,
        headers: { 'Content-Type': 'application/json' },
      }
    )

    // ML service returns: { success: true, data: { prediction, churn_probability, ... } }
    // We must read response.data.data to reach the actual prediction fields.
    const wrapper = response.data
    const data    = wrapper?.data ?? wrapper   // support both wrapped and flat responses

    // Validate the response shape we expect from the ML service
    if (!data || data.prediction === undefined || data.churn_probability === undefined) {
      throw new Error('ML service returned an unexpected response format.')
    }

    metric('ml.prediction', 1, { outcome: 'success' })
    metric('ml.prediction.duration_ms', Math.round(performance.now() - startedAt), { outcome: 'success' })

    return {
      prediction:              data.prediction,          // 'Yes' or 'No'
      churnProbability:        data.churn_probability,   // 0.0 – 1.0
      riskLevel:               data.risk_level || deriveRiskLevel(data.churn_probability),
      importantFactors:        data.important_factors || [],
      modelVersion:            data.model_version || 'v2',
      retentionRecommendation: data.retention_recommendation || null,
    }
  } catch (err) {
    metric('ml.prediction', 1, { outcome: 'error' })
    metric('ml.prediction.duration_ms', Math.round(performance.now() - startedAt), { outcome: 'error' })
    // ── ML service is offline ──────────────────────────────────
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
      const mlError = new Error(
        'ML service is not running. Start the Python service at ' + mlServiceUrl
      )
      mlError.type = 'ML_SERVICE_ERROR'
      throw mlError
    }

    // ── Request timed out ──────────────────────────────────────
    if (err.code === 'ECONNABORTED' || err.message?.includes('timeout')) {
      const mlError = new Error('ML service timed out. Please try again.')
      mlError.type = 'ML_SERVICE_ERROR'
      throw mlError
    }

    // ── ML service returned an HTTP error (FastAPI detail field) ─
    if (err.response) {
      const mlError = new Error(
        err.response.data?.detail || err.response.data?.message ||
        `ML service returned status ${err.response.status}`
      )
      mlError.type = 'ML_SERVICE_ERROR'
      throw mlError
    }

    // ── Any other unexpected error ─────────────────────────────
    const mlError = new Error(err.message || 'Unknown error communicating with ML service.')
    mlError.type = 'ML_SERVICE_ERROR'
    throw mlError
  }
}

/**
 * Derive a risk level from a churn probability when the ML service
 * doesn't explicitly return one.
 */
function deriveRiskLevel(probability) {
  if (probability >= 0.7) return 'HIGH'
  if (probability >= 0.4) return 'MEDIUM'
  return 'LOW'
}

/**
 * Convert a Mongoose Customer document (camelCase DB fields) to the
 * snake_case format the Python ML service expects.
 *
 * Used by bulkPredict so that saved customers can be predicted without
 * manual field mapping in the controller.
 */
function customerToMLPayload(customer) {
  return {
    customer_id:       customer.customerId       || null,
    gender:            customer.gender           || 'Male',
    senior_citizen:    customer.seniorCitizen    ? 1 : 0,
    partner:           customer.partner          || 'No',
    dependents:        customer.dependents       || 'No',
    tenure:            customer.tenure           ?? 0,
    phone_service:     customer.phoneService     || 'No',
    multiple_lines:    customer.multipleLines    || 'No',
    internet_service:  customer.internetService  || 'No',
    online_security:   customer.onlineSecurity   || 'No',
    online_backup:     customer.onlineBackup     || 'No',
    device_protection: customer.deviceProtection || 'No',
    tech_support:      customer.techSupport      || 'No',
    streaming_tv:      customer.streamingTv      || 'No',
    streaming_movies:  customer.streamingMovies  || 'No',
    contract:          customer.contract         || 'Month-to-month',
    paperless_billing: customer.paperlessBilling || 'No',
    payment_method:    customer.paymentMethod    || 'Electronic check',
    monthly_charges:   customer.monthlyCharges   ?? 0,
    total_charges:     customer.totalCharges     ?? 0,
  }
}

module.exports = { callMLService, deriveRiskLevel, customerToMLPayload }
