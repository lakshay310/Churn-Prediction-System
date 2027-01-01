const { query } = require('../config/db')

const FIELD_MAP = [
  { col: 'customer_id',       keys: ['customerId', 'customer_id'],       type: 'string' },
  { col: 'name',              keys: ['name'],                            type: 'string' },
  { col: 'gender',            keys: ['gender'],                          type: 'string' },
  { col: 'age',               keys: ['age'],                             type: 'int' },
  { col: 'senior_citizen',    keys: ['seniorCitizen', 'senior_citizen'], type: 'boolean' },
  { col: 'partner',           keys: ['partner'],                         type: 'string' },
  { col: 'dependents',        keys: ['dependents'],                      type: 'string' },
  { col: 'tenure',            keys: ['tenure'],                          type: 'int' },
  { col: 'monthly_charges',   keys: ['monthlyCharges', 'monthly_charges'], type: 'float' },
  { col: 'total_charges',     keys: ['totalCharges', 'total_charges'],   type: 'float' },
  { col: 'phone_service',     keys: ['phoneService', 'phone_service'],   type: 'string' },
  { col: 'multiple_lines',    keys: ['multipleLines', 'multiple_lines'], type: 'string' },
  { col: 'internet_service',  keys: ['internetService', 'internet_service'], type: 'string' },
  { col: 'online_security',   keys: ['onlineSecurity', 'online_security'], type: 'string' },
  { col: 'online_backup',     keys: ['onlineBackup', 'online_backup'],   type: 'string' },
  { col: 'device_protection', keys: ['deviceProtection', 'device_protection'], type: 'string' },
  { col: 'tech_support',      keys: ['techSupport', 'tech_support'],     type: 'string' },
  { col: 'streaming_tv',      keys: ['streamingTv', 'streaming_tv', 'streamingTV'], type: 'string' },
  { col: 'streaming_movies',  keys: ['streamingMovies', 'streaming_movies'], type: 'string' },
  { col: 'contract',          keys: ['contract'],                        type: 'string' },
  { col: 'paperless_billing', keys: ['paperlessBilling', 'paperless_billing'], type: 'string' },
  { col: 'payment_method',    keys: ['paymentMethod', 'payment_method'], type: 'string' },
]

function coerceValue(raw, type) {
  if (raw === undefined) return undefined
  if (raw === null || raw === '') return null

  switch (type) {
    case 'boolean':
      if (typeof raw === 'boolean') return raw
      if (typeof raw === 'number') return raw === 1
      return ['1', 'yes', 'true'].includes(String(raw).trim().toLowerCase())
    case 'int': {
      const n = parseInt(raw, 10)
      return Number.isNaN(n) ? null : n
    }
    case 'float': {
      const n = parseFloat(raw)
      return Number.isNaN(n) ? null : n
    }
    default:
      return String(raw).trim() || null
  }
}

function extractCustomerColumns(data = {}, { includeDefaults = false } = {}) {
  const cols = {}
  for (const field of FIELD_MAP) {
    let rawVal
    for (const k of field.keys) {
      if (data[k] !== undefined) {
        rawVal = data[k]
        break
      }
    }
    if (rawVal !== undefined) {
      cols[field.col] = coerceValue(rawVal, field.type)
    } else if (includeDefaults) {
      if (field.col === 'senior_citizen') cols[field.col] = false
      else if (field.col === 'tenure' || field.col === 'monthly_charges' || field.col === 'total_charges') {
        cols[field.col] = 0
      } else if (field.col !== 'customer_id') {
        cols[field.col] = null
      }
    }
  }
  return cols
}

function formatCustomer(row) {
  if (!row) return null
  return {
    id:               row.id,
    customerId:       row.customer_id,
    name:             row.name ?? null,
    gender:           row.gender ?? null,
    age:              row.age != null ? Number(row.age) : null,
    seniorCitizen:    Boolean(row.senior_citizen),
    partner:          row.partner ?? null,
    dependents:       row.dependents ?? null,
    tenure:           row.tenure != null ? Number(row.tenure) : 0,
    monthlyCharges:   row.monthly_charges != null ? Number(row.monthly_charges) : 0,
    totalCharges:     row.total_charges != null ? Number(row.total_charges) : 0,
    phoneService:     row.phone_service ?? null,
    multipleLines:    row.multiple_lines ?? null,
    internetService:  row.internet_service ?? null,
    onlineSecurity:   row.online_security ?? null,
    onlineBackup:     row.online_backup ?? null,
    deviceProtection: row.device_protection ?? null,
    techSupport:      row.tech_support ?? null,
    streamingTv:      row.streaming_tv ?? null,
    streamingMovies:  row.streaming_movies ?? null,
    contract:         row.contract ?? null,
    paperlessBilling: row.paperless_billing ?? null,
    paymentMethod:    row.payment_method ?? null,
    createdAt:        row.created_at,
    updatedAt:        row.updated_at,
    // Latest joined prediction fields
    predictionId:            row.prediction_id ?? null,
    churnProbability:        row.churn_probability != null ? Number(row.churn_probability) : null,
    prediction:              row.prediction ?? null,
    riskLevel:               row.risk_level ?? null,
    modelVersion:            row.model_version ?? null,
    importantFactors:        row.important_factors ?? null,
    predictionDate:          row.prediction_date ?? null,
    retentionRecommendation: row.retention_recommendation ?? null,
    retentionStatus:         row.retention_recommendation?.retentionStatus ?? 'PENDING',
  }
}

const LATEST_PRED_CTE = `
  WITH latest_preds AS (
    SELECT DISTINCT ON (customer_id)
      id AS prediction_id,
      customer_id AS pred_customer_id,
      churn_probability,
      prediction,
      risk_level,
      model_version,
      important_factors,
      retention_recommendation,
      created_at AS prediction_date
    FROM predictions
    ORDER BY customer_id, created_at DESC, id DESC
  )
`

const Customer = {
  // ── List with pagination, search, risk and churn filters ──────
  async findAll({ page = 1, limit = 20, search = '', risk = '', churn = '' } = {}) {
    const safeLimit = Math.max(1, parseInt(limit, 10) || 20)
    const safePage = Math.max(1, parseInt(page, 10) || 1)
    const offset = (safePage - 1) * safeLimit

    const conditions = []
    const params = []

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`)
      const idx = params.length
      conditions.push(`(c.name ILIKE $${idx} OR c.customer_id ILIKE $${idx})`)
    }

    if (risk && ['LOW', 'MEDIUM', 'HIGH'].includes(risk.toUpperCase())) {
      params.push(risk.toUpperCase())
      conditions.push(`lp.risk_level = $${params.length}`)
    }

    if (churn && ['Yes', 'No'].includes(churn)) {
      params.push(churn)
      conditions.push(`lp.prediction = $${params.length}`)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    const countQuery = `
      ${LATEST_PRED_CTE}
      SELECT COUNT(*)::int AS total
      FROM customers c
      LEFT JOIN latest_preds lp ON lp.pred_customer_id = c.id
      ${whereClause}
    `

    const dataParams = [...params, safeLimit, offset]
    const dataQuery = `
      ${LATEST_PRED_CTE}
      SELECT
        c.*,
        lp.prediction_id,
        lp.churn_probability,
        lp.prediction,
        lp.risk_level,
        lp.model_version,
        lp.important_factors,
        lp.retention_recommendation,
        lp.prediction_date
      FROM customers c
      LEFT JOIN latest_preds lp ON lp.pred_customer_id = c.id
      ${whereClause}
      ORDER BY c.created_at DESC, c.id DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `

    const [countRes, dataRes] = await Promise.all([
      query(countQuery, params),
      query(dataQuery, dataParams),
    ])

    return {
      customers: dataRes.rows.map(formatCustomer),
      total: countRes.rows[0]?.total ?? 0,
    }
  },

  // ── Single customer with latest prediction ────────────────────
  async findById(id) {
    if (id === undefined || id === null || id === '') return null
    const idStr = String(id).trim()
    const isNumeric = /^\d+$/.test(idStr)

    if (isNumeric) {
      const { rows } = await query(
        `${LATEST_PRED_CTE}
         SELECT
           c.*,
           lp.prediction_id,
           lp.churn_probability,
           lp.prediction,
           lp.risk_level,
           lp.model_version,
           lp.important_factors,
           lp.retention_recommendation,
           lp.prediction_date
         FROM customers c
         LEFT JOIN latest_preds lp ON lp.pred_customer_id = c.id
         WHERE c.id = $1
         LIMIT 1`,
        [parseInt(idStr, 10)]
      )
      if (rows[0]) return formatCustomer(rows[0])
    }

    const { rows } = await query(
      `${LATEST_PRED_CTE}
       SELECT
         c.*,
         lp.prediction_id,
         lp.churn_probability,
         lp.prediction,
         lp.risk_level,
         lp.model_version,
         lp.important_factors,
         lp.retention_recommendation,
         lp.prediction_date
       FROM customers c
       LEFT JOIN latest_preds lp ON lp.pred_customer_id = c.id
       WHERE c.customer_id = $1
       LIMIT 1`,
      [idStr]
    )

    return rows[0] ? formatCustomer(rows[0]) : null
  },

  // ── Create a new customer ─────────────────────────────────────
  async create(data) {
    const cols = extractCustomerColumns(data, { includeDefaults: true })
    if (!cols.customer_id) {
      const err = new Error('customer_id is required.')
      err.statusCode = 400
      throw err
    }

    const colNames = Object.keys(cols)
    const values = Object.values(cols)
    const placeholders = colNames.map((_, idx) => `$${idx + 1}`).join(', ')

    const { rows } = await query(
      `INSERT INTO customers (${colNames.join(', ')})
       VALUES (${placeholders})
       RETURNING *`,
      values
    )
    return formatCustomer(rows[0])
  },

  // ── Update an existing customer ───────────────────────────────
  async update(id, data) {
    const cols = extractCustomerColumns(data, { includeDefaults: false })
    delete cols.customer_id // keep business identifier intact unless intended

    const entries = Object.entries(cols)
    if (entries.length === 0) {
      return Customer.findById(id)
    }

    const setClause = entries.map(([col], idx) => `${col} = $${idx + 1}`).join(', ')
    const values = entries.map(([, val]) => val)
    const idStr = String(id).trim()
    const isNumeric = /^\d+$/.test(idStr)

    if (isNumeric) {
      const { rows } = await query(
        `UPDATE customers
         SET ${setClause}, updated_at = NOW()
         WHERE id = $${values.length + 1}
         RETURNING *`,
        [...values, parseInt(idStr, 10)]
      )
      if (rows[0]) return formatCustomer(rows[0])
    }

    const { rows } = await query(
      `UPDATE customers
       SET ${setClause}, updated_at = NOW()
       WHERE customer_id = $${values.length + 1}
       RETURNING *`,
      [...values, idStr]
    )
    return rows[0] ? formatCustomer(rows[0]) : null
  },

  // ── Delete a customer (cascades predictions via FK) ───────────
  async delete(id) {
    const idStr = String(id).trim()
    const isNumeric = /^\d+$/.test(idStr)

    if (isNumeric) {
      const res = await query(`DELETE FROM customers WHERE id = $1`, [parseInt(idStr, 10)])
      if (res.rowCount > 0) return true
    }

    const res = await query(`DELETE FROM customers WHERE customer_id = $1`, [idStr])
    return res.rowCount > 0
  },

  // ── Upsert by business customerId (used by CSV upload) ────────
  async upsertByCustomerId(data) {
    const cols = extractCustomerColumns(data, { includeDefaults: true })
    if (!cols.customer_id) {
      throw new Error('customer_id is required.')
    }

    const colNames = Object.keys(cols)
    const values = Object.values(cols)
    const placeholders = colNames.map((_, idx) => `$${idx + 1}`).join(', ')

    const updateAssignments = colNames
      .filter((col) => col !== 'customer_id')
      .map((col) => {
        if (col === 'name' || col === 'age') {
          return `${col} = COALESCE(EXCLUDED.${col}, customers.${col})`
        }
        return `${col} = EXCLUDED.${col}`
      })
      .join(', ')

    const { rows } = await query(
      `INSERT INTO customers (${colNames.join(', ')})
       VALUES (${placeholders})
       ON CONFLICT (customer_id)
       DO UPDATE SET ${updateAssignments}, updated_at = NOW()
       RETURNING *, (xmax = 0) AS is_new`,
      values
    )

    const row = rows[0]
    return {
      customer: formatCustomer(row),
      isNew: Boolean(row?.is_new),
    }
  },

  // ── Dashboard stats (customers only) ─────────────────────────
  async getStats() {
    const { rows } = await query(
      `SELECT
         COUNT(*)::int AS total,
         COALESCE(AVG(monthly_charges), 0)::float AS avg_monthly
       FROM customers`
    )
    return {
      totalCustomers: rows[0]?.total ?? 0,
      avgMonthlyCharge: rows[0]?.avg_monthly ?? 0,
    }
  },
}

module.exports = Customer
