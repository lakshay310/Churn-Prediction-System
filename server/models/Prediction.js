const { query } = require('../config/db')

const COLOR_MAP_RISK  = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#10b981' }
const COLOR_MAP_CHURN = { Yes: '#ef4444', No: '#10b981' }

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                     'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatPrediction(row) {
  if (!row) return null
  return {
    id:                      row.id,
    customerId:              row.customer_id,
    businessId:              row.business_id || null,
    name:                    row.customer_name || null,
    gender:                  row.gender || null,
    tenure:                  row.tenure != null ? Number(row.tenure) : null,
    monthlyCharges:          row.monthly_charges != null ? Number(row.monthly_charges) : null,
    contract:                row.contract || null,
    paymentMethod:           row.payment_method || null,
    internetService:         row.internet_service || null,
    churnProbability:        row.churn_probability != null ? Number(row.churn_probability) : 0,
    prediction:              row.prediction,
    riskLevel:               row.risk_level,
    modelVersion:            row.model_version || 'v2',
    importantFactors:        Array.isArray(row.important_factors) ? row.important_factors : [],
    retentionRecommendation: row.retention_recommendation || null,
    retentionStatus:         row.retention_recommendation?.retentionStatus || 'PENDING',
    createdAt:               row.created_at,
  }
}

const Prediction = {
  // ── Get all predictions (paginated), joined with customer info ─
  async findAll({ page = 1, limit = 50, risk = '' } = {}) {
    const safeLimit = Math.max(1, parseInt(limit, 10) || 50)
    const safePage = Math.max(1, parseInt(page, 10) || 1)
    const offset = (safePage - 1) * safeLimit

    const conditions = []
    const params = []

    if (risk && ['LOW', 'MEDIUM', 'HIGH'].includes(risk.toUpperCase())) {
      params.push(risk.toUpperCase())
      conditions.push(`p.risk_level = $${params.length}`)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    const countSql = `SELECT COUNT(*)::int AS total FROM predictions p ${whereClause}`
    const dataSql = `
      SELECT
        p.*,
        c.customer_id AS business_id,
        c.name        AS customer_name,
        c.gender,
        c.tenure,
        c.monthly_charges,
        c.contract,
        c.payment_method,
        c.internet_service
      FROM predictions p
      LEFT JOIN customers c ON c.id = p.customer_id
      ${whereClause}
      ORDER BY p.created_at DESC, p.id DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `

    const [countRes, dataRes] = await Promise.all([
      query(countSql, params),
      query(dataSql, [...params, safeLimit, offset]),
    ])

    return {
      predictions: dataRes.rows.map(formatPrediction),
      total: countRes.rows[0]?.total ?? 0,
    }
  },

  // ── Predictions for a single customer ─────────────────────────
  async findByCustomerId(customerId) {
    if (customerId === undefined || customerId === null || customerId === '') return []
    const idStr = String(customerId).trim()
    const isNumeric = /^\d+$/.test(idStr)

    if (isNumeric) {
      const { rows } = await query(
        `SELECT
           p.*,
           c.customer_id AS business_id,
           c.name        AS customer_name,
           c.gender,
           c.tenure,
           c.monthly_charges,
           c.contract,
           c.payment_method,
           c.internet_service
         FROM predictions p
         LEFT JOIN customers c ON c.id = p.customer_id
         WHERE p.customer_id = $1
         ORDER BY p.created_at DESC, p.id DESC`,
        [parseInt(idStr, 10)]
      )
      if (rows.length > 0) return rows.map(formatPrediction)
    }

    const { rows } = await query(
      `SELECT
         p.*,
         c.customer_id AS business_id,
         c.name        AS customer_name,
         c.gender,
         c.tenure,
         c.monthly_charges,
         c.contract,
         c.payment_method,
         c.internet_service
       FROM predictions p
       INNER JOIN customers c ON c.id = p.customer_id
       WHERE c.customer_id = $1
       ORDER BY p.created_at DESC, p.id DESC`,
      [idStr]
    )
    return rows.map(formatPrediction)
  },

  // ── Store a single prediction ──────────────────────────────────
  async create({ customerId, churnProbability, prediction, riskLevel, modelVersion, importantFactors, retentionRecommendation }) {
    const { rows } = await query(
      `INSERT INTO predictions (
         customer_id,
         churn_probability,
         prediction,
         risk_level,
         model_version,
         important_factors,
         retention_recommendation
       )
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)
       RETURNING *`,
      [
        Number(customerId),
        Number(churnProbability),
        prediction,
        riskLevel,
        modelVersion || 'v2',
        JSON.stringify(Array.isArray(importantFactors) ? importantFactors : []),
        retentionRecommendation ? JSON.stringify(retentionRecommendation) : null,
      ]
    )
    const row = rows[0]
    return {
      id:                      row.id,
      customerId:              row.customer_id,
      churnProbability:        Number(row.churn_probability),
      prediction:              row.prediction,
      riskLevel:               row.risk_level,
      modelVersion:            row.model_version,
      importantFactors:        row.important_factors || [],
      retentionRecommendation: row.retention_recommendation || null,
      createdAt:               row.created_at,
    }
  },

  // ── Update retention action status ─────────────────────────────
  async updateRetentionAction(predictionId, { status, notes }) {
    const patch = { retentionStatus: status }
    if (notes !== undefined) {
      patch.retentionNotes = notes
    }
    const patchJson = JSON.stringify(patch)
    const idStr = String(predictionId ?? '').trim()
    const isNumeric = /^\d+$/.test(idStr)

    // 1. Try updating directly by numeric prediction id
    if (isNumeric) {
      const { rows } = await query(
        `UPDATE predictions
         SET retention_recommendation = COALESCE(retention_recommendation, '{}'::jsonb) || $1::jsonb
         WHERE id = $2
         RETURNING *`,
        [patchJson, parseInt(idStr, 10)]
      )
      if (rows[0]) {
        const enriched = await query(
          `SELECT
             p.*,
             c.customer_id AS business_id,
             c.name        AS customer_name,
             c.gender,
             c.tenure,
             c.monthly_charges,
             c.contract,
             c.payment_method,
             c.internet_service
           FROM predictions p
           LEFT JOIN customers c ON c.id = p.customer_id
           WHERE p.id = $1`,
          [rows[0].id]
        )
        return formatPrediction(enriched.rows[0])
      }
    }

    // 2. Fallback: find customer by numeric id or business customer_id and update their latest prediction
    const customerQuery = isNumeric
      ? await query(`SELECT id FROM customers WHERE id = $1 OR customer_id = $2 LIMIT 1`, [parseInt(idStr, 10), idStr])
      : await query(`SELECT id FROM customers WHERE customer_id = $1 LIMIT 1`, [idStr])

    if (customerQuery.rows[0]) {
      const custId = customerQuery.rows[0].id
      const { rows } = await query(
        `UPDATE predictions
         SET retention_recommendation = COALESCE(retention_recommendation, '{}'::jsonb) || $1::jsonb
         WHERE id = (
           SELECT id FROM predictions
           WHERE customer_id = $2
           ORDER BY created_at DESC, id DESC
           LIMIT 1
         )
         RETURNING *`,
        [patchJson, custId]
      )
      if (rows[0]) {
        const enriched = await query(
          `SELECT
             p.*,
             c.customer_id AS business_id,
             c.name        AS customer_name,
             c.gender,
             c.tenure,
             c.monthly_charges,
             c.contract,
             c.payment_method,
             c.internet_service
           FROM predictions p
           LEFT JOIN customers c ON c.id = p.customer_id
           WHERE p.id = $1`,
          [rows[0].id]
        )
        return formatPrediction(enriched.rows[0])
      }
    }

    // 3. Virtual fallback for client-side manual / mock entries
    if (
      idStr.startsWith('manual-') ||
      idStr.startsWith('CUST-') ||
      idStr.startsWith('mock-')
    ) {
      return {
        id: idStr,
        retentionStatus: status,
        retentionRecommendation: {
          retentionStatus: status,
          retentionNotes: notes,
        },
      }
    }

    return null
  },

  // ── Dashboard aggregated stats (latest prediction per customer) ─
  async getStats() {
    const [custCountRes, latestStatsRes] = await Promise.all([
      query(`SELECT COUNT(*)::int AS total FROM customers`),
      query(`
        WITH latest_preds AS (
          SELECT DISTINCT ON (p.customer_id)
            p.customer_id,
            p.prediction,
            p.risk_level,
            p.churn_probability,
            p.retention_recommendation
          FROM predictions p
          ORDER BY p.customer_id, p.created_at DESC, p.id DESC
        )
        SELECT
          COUNT(*)::int AS total_predicted,
          COUNT(*) FILTER (WHERE lp.prediction = 'Yes')::int AS total_churned,
          COUNT(*) FILTER (WHERE lp.risk_level = 'HIGH')::int AS high_risk,
          COUNT(*) FILTER (WHERE lp.risk_level = 'MEDIUM')::int AS medium_risk,
          COUNT(*) FILTER (WHERE lp.risk_level = 'LOW')::int AS low_risk,
          COUNT(*) FILTER (WHERE lp.retention_recommendation->>'retentionStatus' = 'ACCEPTED')::int AS customers_retained,
          COALESCE(AVG(lp.churn_probability), 0)::float AS avg_churn_probability,
          COALESCE(SUM(c.monthly_charges) FILTER (WHERE lp.risk_level = 'HIGH'), 0)::float AS revenue_at_risk
        FROM latest_preds lp
        LEFT JOIN customers c ON c.id = lp.customer_id
      `),
    ])

    const totalCustomers = custCountRes.rows[0]?.total ?? 0
    const s = latestStatsRes.rows[0] || {}
    const totalChurned = s.total_churned ?? 0

    return {
      totalCustomers,
      totalChurned,
      churnRate:           totalCustomers > 0 ? totalChurned / totalCustomers : 0,
      overallChurnRate:    totalCustomers > 0 ? totalChurned / totalCustomers : 0,
      highRisk:            s.high_risk ?? 0,
      mediumRisk:          s.medium_risk ?? 0,
      lowRisk:             s.low_risk ?? 0,
      customersRetained:   s.customers_retained ?? 0,
      avgChurnProbability: s.avg_churn_probability ?? 0,
      revenueAtRisk:       s.revenue_at_risk ?? 0,
    }
  },

  // ── Churn trend: last 6 months ─────────────────────────────────
  async getChurnTrend() {
    const { rows } = await query(`
      WITH monthly_latest AS (
        SELECT DISTINCT ON (customer_id, DATE_TRUNC('month', created_at))
          customer_id,
          DATE_TRUNC('month', created_at) AS month_start,
          prediction
        FROM predictions
        WHERE created_at >= (DATE_TRUNC('month', NOW()) - INTERVAL '5 months')
        ORDER BY customer_id, DATE_TRUNC('month', created_at), created_at DESC, id DESC
      )
      SELECT
        EXTRACT(YEAR FROM month_start)::int  AS yr,
        EXTRACT(MONTH FROM month_start)::int AS mo,
        COUNT(*)::int AS customers,
        COUNT(*) FILTER (WHERE prediction = 'Yes')::int AS churned
      FROM monthly_latest
      GROUP BY month_start
      ORDER BY yr ASC, mo ASC
    `)

    return rows.map((r) => {
      const churnRate = r.customers > 0 ? parseFloat(((r.churned / r.customers) * 100).toFixed(1)) : 0
      return {
        month:     MONTH_NAMES[r.mo - 1],
        customers: r.customers,
        churned:   r.churned,
        churnRate,
        rate:      churnRate,
      }
    })
  },

  // ── Contract distribution ──────────────────────────────────────
  async getContractDistribution() {
    const { rows } = await query(`
      WITH latest_preds AS (
        SELECT DISTINCT ON (customer_id)
          customer_id,
          prediction
        FROM predictions
        ORDER BY customer_id, created_at DESC, id DESC
      )
      SELECT
        c.contract AS name,
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE lp.prediction = 'Yes')::int AS churned
      FROM customers c
      LEFT JOIN latest_preds lp ON lp.customer_id = c.id
      WHERE c.contract IS NOT NULL
      GROUP BY c.contract
      ORDER BY total DESC
    `)

    return rows.map((r) => ({
      contract:  r.name,
      name:      r.name,
      total:     r.total,
      value:     r.total,
      churned:   r.churned,
      churnRate: r.total > 0 ? parseFloat(((r.churned / r.total) * 100).toFixed(1)) : 0,
    }))
  },

  // ── Tenure distribution buckets ────────────────────────────────
  async getTenureDistribution() {
    const { rows } = await query(`
      WITH latest_preds AS (
        SELECT DISTINCT ON (customer_id)
          customer_id,
          prediction
        FROM predictions
        ORDER BY customer_id, created_at DESC, id DESC
      ),
      bucketed AS (
        SELECT
          CASE
            WHEN COALESCE(c.tenure, 0) <= 12 THEN '0-12m'
            WHEN c.tenure <= 24 THEN '13-24m'
            WHEN c.tenure <= 36 THEN '25-36m'
            WHEN c.tenure <= 48 THEN '37-48m'
            WHEN c.tenure <= 60 THEN '49-60m'
            ELSE '60m+'
          END AS range,
          CASE
            WHEN COALESCE(c.tenure, 0) <= 12 THEN 1
            WHEN c.tenure <= 24 THEN 2
            WHEN c.tenure <= 36 THEN 3
            WHEN c.tenure <= 48 THEN 4
            WHEN c.tenure <= 60 THEN 5
            ELSE 6
          END AS sort_order,
          lp.prediction
        FROM customers c
        LEFT JOIN latest_preds lp ON lp.customer_id = c.id
      )
      SELECT
        range,
        COUNT(*)::int AS customers,
        COUNT(*) FILTER (WHERE prediction = 'Yes')::int AS churned
      FROM bucketed
      GROUP BY range, sort_order
      ORDER BY sort_order ASC
    `)

    return rows.map((r) => ({
      range:     r.range,
      customers: r.customers,
      churned:   r.churned,
      churnRate: r.customers > 0 ? parseFloat(((r.churned / r.customers) * 100).toFixed(1)) : 0,
    }))
  },

  // ── Risk distribution ──────────────────────────────────────────
  async getRiskDistribution() {
    const { rows } = await query(`
      WITH latest_preds AS (
        SELECT DISTINCT ON (customer_id)
          customer_id,
          risk_level
        FROM predictions
        ORDER BY customer_id, created_at DESC, id DESC
      )
      SELECT
        risk_level AS name,
        COUNT(*)::int AS value
      FROM latest_preds
      WHERE risk_level IS NOT NULL
      GROUP BY risk_level
    `)

    return rows.map((r) => ({
      name:  r.name,
      value: r.value,
      fill:  COLOR_MAP_RISK[r.name] || '#6366f1',
    }))
  },

  // ── Churn distribution (Yes / No) ─────────────────────────────
  async getChurnDistribution() {
    const { rows } = await query(`
      WITH latest_preds AS (
        SELECT DISTINCT ON (customer_id)
          customer_id,
          prediction
        FROM predictions
        ORDER BY customer_id, created_at DESC, id DESC
      )
      SELECT
        prediction,
        COUNT(*)::int AS value
      FROM latest_preds
      WHERE prediction IS NOT NULL
      GROUP BY prediction
    `)

    return rows.map((r) => ({
      name:  r.prediction === 'Yes' ? 'Likely to Churn' : 'Likely to Stay',
      value: r.value,
      color: COLOR_MAP_CHURN[r.prediction] || '#6366f1',
    }))
  },

  // ── Payment-method wise churn (used by report) ─────────────────
  async getPaymentMethodWiseChurn() {
    const { rows } = await query(`
      WITH latest_preds AS (
        SELECT DISTINCT ON (customer_id)
          customer_id,
          prediction
        FROM predictions
        ORDER BY customer_id, created_at DESC, id DESC
      )
      SELECT
        c.payment_method AS name,
        COUNT(*)::int AS value,
        COUNT(*) FILTER (WHERE lp.prediction = 'Yes')::int AS churned
      FROM customers c
      LEFT JOIN latest_preds lp ON lp.customer_id = c.id
      WHERE c.payment_method IS NOT NULL
      GROUP BY c.payment_method
      ORDER BY value DESC
    `)

    return rows.map((r) => ({
      name:      r.name,
      value:     r.value,
      total:     r.value,
      churned:   r.churned,
      churnRate: r.value > 0 ? parseFloat(((r.churned / r.value) * 100).toFixed(1)) : 0,
    }))
  },
}

module.exports = Prediction
