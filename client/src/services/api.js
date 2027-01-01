/**
 * Centralized Axios API Service
 *
 * All HTTP calls go through this module.
 * Swap VITE_API_URL in .env to point to any backend.
 * Never scatter raw axios calls across components.
 *
 * Response shapes match the Node.js backend we built:
 *   POST /api/auth/login      → { token, user }
 *   GET  /api/customers       → { success, customers, pagination }
 *   GET  /api/customers/:id   → { success, data: customer }
 *   GET  /api/dashboard/stats → { success, totalCustomers, highRisk, ... }
 *   POST /api/upload          → { success, inserted, skipped, errors }
 *   GET  /api/predictions     → { success, predictions, total }
 *   POST /api/predictions/predict → { success, data: { prediction, churnProbability, ... } }
 *   GET  /api/reports         → { success, totalCustomers, churnRate, ... }
 */

import axios from 'axios'

const BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api')

// ── Axios instance ──────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// ── Request interceptor — attach auth token ──────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('churn_auth_token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
      config.headers['X-Auth-Token'] = token
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ── Response interceptor — handle global errors ──────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status } = error.response
      if (status === 401) {
        const requestUrl = error.config?.url?.replace(/\/+$/, '')
        const isPublicAuthRequest =
          requestUrl === '/auth/login' || requestUrl === '/auth/register'

        // Clear an invalid session without interrupting the login/register form.
        localStorage.removeItem('churn_auth_token')
        localStorage.removeItem('churn_user')
        if (!isPublicAuthRequest && window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

// ── Helpers ──────────────────────────────────────────────────
const handleError = (error) => {
  if (error.response) {
    const msg = error.response.data?.message || `Server error (${error.response.status})`
    throw new Error(msg)
  } else if (error.request) {
    throw new Error('Network error — unable to reach server. Is the backend running on port 5000?')
  } else {
    throw new Error(error.message || 'An unexpected error occurred.')
  }
}

// ────────────────────────────────────────────────────────────
// Authentication
// ────────────────────────────────────────────────────────────

/**
 * POST /api/auth/login
 * @param {{ email: string, password: string }} credentials
 * @returns {{ token: string, user: object }}
 */
export const login = async (credentials) => {
  try {
    const response = await api.post('/auth/login', credentials)
    return response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * POST /api/auth/register
 * @param {{ name: string, email: string, password: string, role?: string }} data
 * @returns {{ token: string, user: object }}
 */
export const register = async (data) => {
  try {
    const response = await api.post('/auth/register', data)
    return response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * POST /api/auth/logout
 * Backend doesn't have a real logout endpoint — we just clear local state.
 * Kept for backward compat with AuthContext.
 */
export const logout = async () => {
  // No server-side logout needed (JWT is stateless).
  // AuthContext will clear localStorage.
}

/**
 * GET /api/auth/me
 * @returns {{ user: object }}
 */
export const getMe = async () => {
  try {
    const response = await api.get('/auth/me')
    return response.data
  } catch (error) {
    handleError(error)
  }
}

// ────────────────────────────────────────────────────────────
// Dashboard
// ────────────────────────────────────────────────────────────

/**
 * GET /api/dashboard/stats
 * @returns {{ totalCustomers, highRisk, mediumRisk, lowRisk, overallChurnRate, avgChurnProbability, revenueAtRisk }}
 */
export const getDashboardStats = async () => {
  try {
    const response = await api.get('/dashboard/stats')
    return response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * GET /api/dashboard/churn-distribution
 */
export const getChurnDistribution = async () => {
  try {
    const response = await api.get('/dashboard/churn-distribution')
    return response.data?.data || []
  } catch (error) {
    handleError(error)
  }
}

/**
 * GET /api/dashboard/risk-distribution
 */
export const getRiskDistribution = async () => {
  try {
    const response = await api.get('/dashboard/risk-distribution')
    return response.data?.data || []
  } catch (error) {
    handleError(error)
  }
}

/**
 * GET /api/dashboard/contracts
 */
export const getContractDistribution = async () => {
  try {
    const response = await api.get('/dashboard/contracts')
    return response.data?.data || []
  } catch (error) {
    handleError(error)
  }
}

/**
 * GET /api/dashboard/tenure
 */
export const getTenureDistribution = async () => {
  try {
    const response = await api.get('/dashboard/tenure')
    return response.data?.data || []
  } catch (error) {
    handleError(error)
  }
}

/**
 * GET /api/dashboard/churn-trend
 */
export const getChurnTrend = async () => {
  try {
    const response = await api.get('/dashboard/churn-trend')
    return response.data?.data || []
  } catch (error) {
    handleError(error)
  }
}

// ────────────────────────────────────────────────────────────
// Customers
// ────────────────────────────────────────────────────────────

/**
 * GET /api/customers
 * @param {{ page?: number, limit?: number, search?: string, risk?: string, churn?: string }} params
 * @returns {{ customers: Customer[], pagination: object }}
 */
export const getCustomers = async (params = {}) => {
  try {
    const response = await api.get('/customers', { params })
    return response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * GET /api/customers/:id
 * Backend returns { success, data: customer }
 * @param {string|number} id
 * @returns {Customer}
 */
export const getCustomerById = async (id) => {
  try {
    const response = await api.get(`/customers/${id}`)
    // Backend wraps response in { success, data: {...} }
    return response.data?.data ?? response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * POST /api/customers
 */
export const createCustomer = async (data) => {
  try {
    const response = await api.post('/customers', data)
    return response.data?.data ?? response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * PUT /api/customers/:id
 */
export const updateCustomer = async (id, data) => {
  try {
    const response = await api.put(`/customers/${id}`, data)
    return response.data?.data ?? response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * DELETE /api/customers/:id
 */
export const deleteCustomer = async (id) => {
  try {
    const response = await api.delete(`/customers/${id}`)
    return response.data
  } catch (error) {
    handleError(error)
  }
}

// ────────────────────────────────────────────────────────────
// Upload
// ────────────────────────────────────────────────────────────

/**
 * POST /api/upload  (multipart/form-data)
 * Backend returns { success, message, inserted, skipped, errors }
 * @param {File} file
 * @param {(progress: number) => void} onProgress
 * @returns {{ message: string, inserted: number, skipped: number, errors: [] }}
 */
export const uploadCSV = async (file, onProgress) => {
  try {
    const formData = new FormData()
    formData.append('file', file)

    const response = await api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          onProgress(pct)
        }
      },
    })
    return response.data
  } catch (error) {
    handleError(error)
  }
}

// ────────────────────────────────────────────────────────────
// Predictions
// ────────────────────────────────────────────────────────────

/**
 * GET /api/predictions
 * @param {{ page?: number, limit?: number, risk?: string }} params
 * @returns {{ predictions: Prediction[], total: number }}
 */
export const getPredictions = async (params = {}) => {
  try {
    const response = await api.get('/predictions', { params })
    return response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * GET /api/predictions/:customerId
 * @param {string|number} customerId  (DB id, not business customer_id)
 * @returns {{ predictions: Prediction[] }}
 */
export const getPredictionByCustomer = async (customerId) => {
  try {
    const response = await api.get(`/predictions/${customerId}`)
    return response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * POST /api/predictions/predict
 * Sends customer features to the ML service via the Node backend.
 * Backend returns { success, data: { prediction, churnProbability, riskLevel, importantFactors, ... } }
 *
 * @param {object} customerFeatures
 * @returns {{ prediction, churnProbability, riskLevel, importantFactors, modelVersion }}
 */
export const predictSingle = async (customerFeatures) => {
  try {
    const response = await api.post('/predictions/predict', customerFeatures)
    // Unwrap the nested data object from our backend response
    const inner = response.data?.data ?? response.data
    return {
      prediction:              inner.prediction,
      churnProbability:        inner.churnProbability,
      riskLevel:               inner.riskLevel,
      importantFactors:        inner.importantFactors || [],
      retentionRecommendation: inner.retentionRecommendation || null,
      modelVersion:            inner.modelVersion || 'v2',
      savedPrediction:         inner.savedPrediction || null,
    }
  } catch (error) {
    handleError(error)
  }
}

/**
 * POST /api/predictions/:id/retention-action
 * Record a retention action outcome (OFFERED, ACCEPTED, DECLINED)
 */
export const recordRetentionAction = async (predictionId, { status, notes = '' }) => {
  try {
    const response = await api.post(`/predictions/${predictionId}/retention-action`, { status, notes })
    return response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * POST /api/predictions/recalculate/:customerId
 * Re-run ML model and Gemini retention analysis for an existing customer
 */
export const recalculatePrediction = async (customerId) => {
  try {
    const response = await api.post(`/predictions/recalculate/${customerId}`)
    return response.data?.data ?? response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * POST /api/predictions/bulk
 * @param {{ customerIds?: number[] }} body
 */
export const bulkPredict = async (body = {}) => {
  try {
    const response = await api.post('/predictions/bulk', body)
    return response.data
  } catch (error) {
    handleError(error)
  }
}

// ────────────────────────────────────────────────────────────
// Reports
// ────────────────────────────────────────────────────────────

/**
 * GET /api/reports
 * @returns {ReportData}
 */
export const getReports = async () => {
  try {
    const response = await api.get('/reports')
    return response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * POST /api/reports/export/csv
 * Returns a CSV blob
 */
export const exportReportCSV = async () => {
  try {
    const response = await api.post('/reports/export/csv', {}, { responseType: 'blob' })
    return response.data
  } catch (error) {
    handleError(error)
  }
}

/**
 * POST /api/reports/export/pdf
 * Returns an HTML blob (printable as PDF)
 */
export const exportReportPDF = async () => {
  try {
    const response = await api.post('/reports/export/pdf', {}, { responseType: 'blob' })
    return response.data
  } catch (error) {
    handleError(error)
  }
}

export default api
