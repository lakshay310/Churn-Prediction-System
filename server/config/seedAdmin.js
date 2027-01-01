/**
 * seedAdmin.js
 * ─────────────────────────────────────────────────────────────────────
 * Creates the demo admin account AND seeds 20 realistic customers with
 * predictions so the dashboard is populated on first boot.
 *
 * Idempotent & concurrency-safe: skips seeding if demo customers exist.
 * Called automatically from server.js after connectDB().
 */

const bcrypt = require('bcryptjs')
const { query } = require('../config/db')

const ADMIN_EMAIL    = 'admin@churnai.com'
const ADMIN_PASSWORD = 'password123'
const ADMIN_NAME     = 'Admin User'

// ── 20 realistic demo customers ──────────────────────────────────────
const DEMO_CUSTOMERS = [
  { customerId: 'CUST-0001', name: 'Aarav Sharma',    gender: 'Male',   age: 34, tenure: 2,  contract: 'Month-to-month', monthlyCharges: 89.50,  totalCharges: 179.00,  internetService: 'Fiber optic', paymentMethod: 'Electronic check',     paperlessBilling: 'Yes', onlineSecurity: 'No',  techSupport: 'No',  partner: 'No',  dependents: 'No',  seniorCitizen: false },
  { customerId: 'CUST-0002', name: 'Priya Patel',     gender: 'Female', age: 45, tenure: 24, contract: 'One year',       monthlyCharges: 64.30,  totalCharges: 1543.20, internetService: 'DSL',         paymentMethod: 'Mailed check',         paperlessBilling: 'No',  onlineSecurity: 'Yes', techSupport: 'Yes', partner: 'Yes', dependents: 'Yes', seniorCitizen: false },
  { customerId: 'CUST-0003', name: 'Rohan Verma',     gender: 'Male',   age: 28, tenure: 1,  contract: 'Month-to-month', monthlyCharges: 95.75,  totalCharges: 95.75,   internetService: 'Fiber optic', paymentMethod: 'Electronic check',     paperlessBilling: 'Yes', onlineSecurity: 'No',  techSupport: 'No',  partner: 'No',  dependents: 'No',  seniorCitizen: false },
  { customerId: 'CUST-0004', name: 'Sneha Iyer',      gender: 'Female', age: 52, tenure: 48, contract: 'Two year',       monthlyCharges: 45.20,  totalCharges: 2169.60, internetService: 'DSL',         paymentMethod: 'Bank transfer (auto)', paperlessBilling: 'No',  onlineSecurity: 'Yes', techSupport: 'Yes', partner: 'Yes', dependents: 'No',  seniorCitizen: true  },
  { customerId: 'CUST-0005', name: 'Vikram Singh',    gender: 'Male',   age: 61, tenure: 3,  contract: 'Month-to-month', monthlyCharges: 78.90,  totalCharges: 236.70,  internetService: 'Fiber optic', paymentMethod: 'Electronic check',     paperlessBilling: 'Yes', onlineSecurity: 'No',  techSupport: 'No',  partner: 'No',  dependents: 'No',  seniorCitizen: true  },
  { customerId: 'CUST-0006', name: 'Meera Nair',      gender: 'Female', age: 39, tenure: 60, contract: 'Two year',       monthlyCharges: 55.40,  totalCharges: 3324.00, internetService: 'Fiber optic', paymentMethod: 'Credit card (auto)',   paperlessBilling: 'Yes', onlineSecurity: 'Yes', techSupport: 'Yes', partner: 'Yes', dependents: 'Yes', seniorCitizen: false },
  { customerId: 'CUST-0007', name: 'Arjun Gupta',     gender: 'Male',   age: 23, tenure: 5,  contract: 'Month-to-month', monthlyCharges: 102.15, totalCharges: 510.75,  internetService: 'Fiber optic', paymentMethod: 'Electronic check',     paperlessBilling: 'Yes', onlineSecurity: 'No',  techSupport: 'No',  partner: 'No',  dependents: 'No',  seniorCitizen: false },
  { customerId: 'CUST-0008', name: 'Kavya Reddy',     gender: 'Female', age: 47, tenure: 36, contract: 'One year',       monthlyCharges: 69.85,  totalCharges: 2514.60, internetService: 'DSL',         paymentMethod: 'Mailed check',         paperlessBilling: 'No',  onlineSecurity: 'Yes', techSupport: 'No',  partner: 'Yes', dependents: 'Yes', seniorCitizen: false },
  { customerId: 'CUST-0009', name: 'Rahul Joshi',     gender: 'Male',   age: 55, tenure: 8,  contract: 'Month-to-month', monthlyCharges: 88.20,  totalCharges: 705.60,  internetService: 'Fiber optic', paymentMethod: 'Electronic check',     paperlessBilling: 'Yes', onlineSecurity: 'No',  techSupport: 'No',  partner: 'No',  dependents: 'No',  seniorCitizen: true  },
  { customerId: 'CUST-0010', name: 'Ananya Banerjee', gender: 'Female', age: 31, tenure: 72, contract: 'Two year',       monthlyCharges: 38.75,  totalCharges: 2790.00, internetService: 'No',          paymentMethod: 'Bank transfer (auto)', paperlessBilling: 'No',  onlineSecurity: 'No',  techSupport: 'No',  partner: 'Yes', dependents: 'Yes', seniorCitizen: false },
  { customerId: 'CUST-0011', name: 'Karan Mehta',     gender: 'Male',   age: 42, tenure: 12, contract: 'One year',       monthlyCharges: 75.50,  totalCharges: 906.00,  internetService: 'DSL',         paymentMethod: 'Credit card (auto)',   paperlessBilling: 'Yes', onlineSecurity: 'Yes', techSupport: 'Yes', partner: 'No',  dependents: 'No',  seniorCitizen: false },
  { customerId: 'CUST-0012', name: 'Divya Mishra',    gender: 'Female', age: 26, tenure: 2,  contract: 'Month-to-month', monthlyCharges: 110.45, totalCharges: 220.90,  internetService: 'Fiber optic', paymentMethod: 'Electronic check',     paperlessBilling: 'Yes', onlineSecurity: 'No',  techSupport: 'No',  partner: 'No',  dependents: 'No',  seniorCitizen: false },
  { customerId: 'CUST-0013', name: 'Siddharth Rao',   gender: 'Male',   age: 68, tenure: 56, contract: 'Two year',       monthlyCharges: 52.30,  totalCharges: 2928.80, internetService: 'DSL',         paymentMethod: 'Mailed check',         paperlessBilling: 'No',  onlineSecurity: 'Yes', techSupport: 'Yes', partner: 'Yes', dependents: 'No',  seniorCitizen: true  },
  { customerId: 'CUST-0014', name: 'Pooja Kulkarni',  gender: 'Female', age: 35, tenure: 7,  contract: 'Month-to-month', monthlyCharges: 84.60,  totalCharges: 592.20,  internetService: 'Fiber optic', paymentMethod: 'Electronic check',     paperlessBilling: 'Yes', onlineSecurity: 'No',  techSupport: 'No',  partner: 'No',  dependents: 'No',  seniorCitizen: false },
  { customerId: 'CUST-0015', name: 'Nikhil Tiwari',   gender: 'Male',   age: 49, tenure: 30, contract: 'One year',       monthlyCharges: 60.10,  totalCharges: 1803.00, internetService: 'DSL',         paymentMethod: 'Bank transfer (auto)', paperlessBilling: 'Yes', onlineSecurity: 'Yes', techSupport: 'No',  partner: 'Yes', dependents: 'Yes', seniorCitizen: false },
  { customerId: 'CUST-0016', name: 'Swati Agarwal',   gender: 'Female', age: 57, tenure: 4,  contract: 'Month-to-month', monthlyCharges: 93.80,  totalCharges: 375.20,  internetService: 'Fiber optic', paymentMethod: 'Electronic check',     paperlessBilling: 'Yes', onlineSecurity: 'No',  techSupport: 'No',  partner: 'No',  dependents: 'No',  seniorCitizen: true  },
  { customerId: 'CUST-0017', name: 'Abhishek Das',    gender: 'Male',   age: 33, tenure: 48, contract: 'Two year',       monthlyCharges: 48.25,  totalCharges: 2316.00, internetService: 'DSL',         paymentMethod: 'Credit card (auto)',   paperlessBilling: 'No',  onlineSecurity: 'Yes', techSupport: 'Yes', partner: 'Yes', dependents: 'No',  seniorCitizen: false },
  { customerId: 'CUST-0018', name: 'Ritika Saxena',   gender: 'Female', age: 29, tenure: 1,  contract: 'Month-to-month', monthlyCharges: 98.00,  totalCharges: 98.00,   internetService: 'Fiber optic', paymentMethod: 'Electronic check',     paperlessBilling: 'Yes', onlineSecurity: 'No',  techSupport: 'No',  partner: 'No',  dependents: 'No',  seniorCitizen: false },
  { customerId: 'CUST-0019', name: 'Manish Kapoor',   gender: 'Male',   age: 44, tenure: 20, contract: 'One year',       monthlyCharges: 71.40,  totalCharges: 1428.00, internetService: 'DSL',         paymentMethod: 'Mailed check',         paperlessBilling: 'No',  onlineSecurity: 'Yes', techSupport: 'Yes', partner: 'Yes', dependents: 'Yes', seniorCitizen: false },
  { customerId: 'CUST-0020', name: 'Tanvi Bose',      gender: 'Female', age: 37, tenure: 65, contract: 'Two year',       monthlyCharges: 42.00,  totalCharges: 2730.00, internetService: 'No',          paymentMethod: 'Bank transfer (auto)', paperlessBilling: 'No',  onlineSecurity: 'No',  techSupport: 'No',  partner: 'Yes', dependents: 'Yes', seniorCitizen: false },
]

// ── Prediction data aligned with customer risk profiles ─────────────
const PREDICTION_DATA = [
  { idx: 0,  churnProbability: 0.87, prediction: 'Yes', riskLevel: 'HIGH',   importantFactors: ['Month-to-month contract', 'No online security', 'High monthly charges', 'Short tenure'] },
  { idx: 1,  churnProbability: 0.18, prediction: 'No',  riskLevel: 'LOW',    importantFactors: ['Long tenure', 'One year contract', 'Has tech support'] },
  { idx: 2,  churnProbability: 0.91, prediction: 'Yes', riskLevel: 'HIGH',   importantFactors: ['Month-to-month contract', 'Electronic check payment', 'Very short tenure', 'No security'] },
  { idx: 3,  churnProbability: 0.09, prediction: 'No',  riskLevel: 'LOW',    importantFactors: ['Two year contract', 'Long tenure', 'Has tech support', 'Automatic payment'] },
  { idx: 4,  churnProbability: 0.76, prediction: 'Yes', riskLevel: 'HIGH',   importantFactors: ['Senior citizen', 'Month-to-month contract', 'Short tenure', 'No security'] },
  { idx: 5,  churnProbability: 0.12, prediction: 'No',  riskLevel: 'LOW',    importantFactors: ['Two year contract', 'Long tenure', 'Has partner & dependents', 'Automatic payment'] },
  { idx: 6,  churnProbability: 0.82, prediction: 'Yes', riskLevel: 'HIGH',   importantFactors: ['Month-to-month contract', 'No online security', 'Electronic check', 'Very high charges'] },
  { idx: 7,  churnProbability: 0.31, prediction: 'No',  riskLevel: 'MEDIUM', importantFactors: ['One year contract', 'Has dependents', 'Mailed check payment'] },
  { idx: 8,  churnProbability: 0.69, prediction: 'Yes', riskLevel: 'HIGH',   importantFactors: ['Senior citizen', 'Month-to-month contract', 'No security', 'Electronic check'] },
  { idx: 9,  churnProbability: 0.07, prediction: 'No',  riskLevel: 'LOW',    importantFactors: ['Two year contract', 'Longest tenure', 'Automatic payment', 'Has dependents'] },
  { idx: 10, churnProbability: 0.38, prediction: 'No',  riskLevel: 'MEDIUM', importantFactors: ['One year contract', 'Has tech support', 'Credit card payment'] },
  { idx: 11, churnProbability: 0.93, prediction: 'Yes', riskLevel: 'HIGH',   importantFactors: ['Month-to-month contract', 'Very short tenure', 'Highest monthly charges', 'Electronic check'] },
  { idx: 12, churnProbability: 0.11, prediction: 'No',  riskLevel: 'LOW',    importantFactors: ['Two year contract', 'Long tenure', 'Senior citizen with support', 'Has partner'] },
  { idx: 13, churnProbability: 0.74, prediction: 'Yes', riskLevel: 'HIGH',   importantFactors: ['Month-to-month contract', 'No security', 'Electronic check', 'Short tenure'] },
  { idx: 14, churnProbability: 0.42, prediction: 'No',  riskLevel: 'MEDIUM', importantFactors: ['One year contract', 'Has dependents', 'Automatic payment', 'Good tenure'] },
  { idx: 15, churnProbability: 0.85, prediction: 'Yes', riskLevel: 'HIGH',   importantFactors: ['Senior citizen', 'Month-to-month contract', 'No security', 'Short tenure'] },
  { idx: 16, churnProbability: 0.14, prediction: 'No',  riskLevel: 'LOW',    importantFactors: ['Two year contract', 'Long tenure', 'Has tech support', 'Credit card payment'] },
  { idx: 17, churnProbability: 0.89, prediction: 'Yes', riskLevel: 'HIGH',   importantFactors: ['Month-to-month contract', 'Very short tenure', 'No security', 'Electronic check'] },
  { idx: 18, churnProbability: 0.35, prediction: 'No',  riskLevel: 'MEDIUM', importantFactors: ['One year contract', 'Has tech support', 'Has dependents', 'Good tenure'] },
  { idx: 19, churnProbability: 0.06, prediction: 'No',  riskLevel: 'LOW',    importantFactors: ['Two year contract', 'Long tenure', 'Has dependents', 'Automatic payment'] },
]

// ── Main seed function ───────────────────────────────────────────────
const seedDemo = async () => {
  try {
    // ── 1. Ensure admin user exists ────────────────────────────────
    const existingAdmin = await query(
      `SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
      [ADMIN_EMAIL]
    )

    if (existingAdmin.rows.length === 0) {
      const hash = await bcrypt.hash(ADMIN_PASSWORD, 12)
      await query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, LOWER($2), $3, 'admin')
         ON CONFLICT (email) DO NOTHING`,
        [ADMIN_NAME, ADMIN_EMAIL, hash]
      )
      console.log(`  ✅  Demo admin created → ${ADMIN_EMAIL}`)
    } else {
      console.log(`  ℹ️   Demo admin already exists → ${ADMIN_EMAIL}`)
    }

    // ── 2. Check if demo customers already seeded ──────────────────
    const demoIds = DEMO_CUSTOMERS.map((c) => c.customerId)
    const { rows: countRows } = await query(
      `SELECT COUNT(*)::int AS count FROM customers WHERE customer_id = ANY($1::text[])`,
      [demoIds]
    )
    const existingCount = countRows[0]?.count ?? 0

    if (existingCount >= DEMO_CUSTOMERS.length) {
      console.log(`  ℹ️   Demo customers already seeded (${existingCount}) — skipping.`)
      return
    }

    // ── 3. Insert customers idempotently ───────────────────────────
    console.log(`  🌱  Seeding ${DEMO_CUSTOMERS.length} demo customers…`)
    const customerDbIds = []

    for (const cData of DEMO_CUSTOMERS) {
      const { rows } = await query(
        `INSERT INTO customers (
           customer_id, name, gender, age, tenure, contract,
           monthly_charges, total_charges, internet_service, payment_method,
           paperless_billing, online_security, tech_support, partner,
           dependents, senior_citizen
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT (customer_id) DO UPDATE SET customer_id = EXCLUDED.customer_id
         RETURNING id`,
        [
          cData.customerId,
          cData.name,
          cData.gender,
          cData.age,
          cData.tenure,
          cData.contract,
          cData.monthlyCharges,
          cData.totalCharges,
          cData.internetService,
          cData.paymentMethod,
          cData.paperlessBilling,
          cData.onlineSecurity,
          cData.techSupport,
          cData.partner,
          cData.dependents,
          cData.seniorCitizen,
        ]
      )
      customerDbIds.push(rows[0].id)
    }

    // ── 4. Insert predictions if customer has none ─────────────────
    console.log(`  🔮  Seeding ${PREDICTION_DATA.length} demo predictions…`)

    for (const pred of PREDICTION_DATA) {
      const dbCustomerId = customerDbIds[pred.idx]
      if (!dbCustomerId) continue

      const existingPred = await query(
        `SELECT id FROM predictions WHERE customer_id = $1 LIMIT 1`,
        [dbCustomerId]
      )
      if (existingPred.rows.length > 0) continue

      await query(
        `INSERT INTO predictions (
           customer_id, churn_probability, prediction, risk_level,
           model_version, important_factors
         )
         VALUES ($1, $2, $3, $4, 'v1-demo', $5::jsonb)`,
        [
          dbCustomerId,
          pred.churnProbability,
          pred.prediction,
          pred.riskLevel,
          JSON.stringify(pred.importantFactors),
        ]
      )
    }

    console.log('  ✅  Demo data seeded successfully!')
  } catch (err) {
    console.error('  ⚠️   seedDemo error:', err.message)
    // Non-fatal — server still starts
  }
}

module.exports = seedDemo
