const { generateRuleBasedRecommendation } = require('./utils/geminiService')

const profiles = [
  {
    name: "Profile 1: High Risk + Month-to-Month + High Monthly Charges ($85/mo)",
    customer: { tenure: 2, monthlyCharges: 85.0, contract: 'Month-to-month', internetService: 'Fiber optic', techSupport: 'No' },
    ml: { churnProbability: 0.88, riskLevel: 'HIGH' }
  },
  {
    name: "Profile 2: Fiber Optic Internet without Tech Support or Security",
    customer: { tenure: 14, monthlyCharges: 60.0, contract: 'One year', internetService: 'Fiber optic', techSupport: 'No' },
    ml: { churnProbability: 0.52, riskLevel: 'MEDIUM' }
  },
  {
    name: "Profile 3: Long-Tenure Customer (48 months) in Risk Zone",
    customer: { tenure: 48, monthlyCharges: 90.0, contract: 'One year', internetService: 'Fiber optic', techSupport: 'Yes' },
    ml: { churnProbability: 0.58, riskLevel: 'MEDIUM' }
  },
  {
    name: "Profile 4: Low-Risk Stable Account (Tenure 50, Two-Year Contract)",
    customer: { tenure: 50, monthlyCharges: 35.0, contract: 'Two year', internetService: 'DSL', techSupport: 'Yes' },
    ml: { churnProbability: 0.08, riskLevel: 'LOW' }
  }
]

console.log("=== TESTING TELECOM RETENTION PLAYBOOK LOGIC ===\n")
for (const p of profiles) {
  const rec = generateRuleBasedRecommendation(p.customer, p.ml)
  console.log(`--- ${p.name} ---`)
  console.log(`Recommended Package : ${rec.recommendedService}`)
  console.log(`Business Reasoning  : ${rec.reasoning}`)
  console.log(`Agent Next Action   : ${rec.recommendedAction}`)
  console.log(`Intervention Urgency: ${rec.urgency}`)
  console.log(`Expected ROI/Impact : ${rec.expectedImpact}`)
  console.log(`Customer Script     : "${rec.suggestedCustomerMessage}"\n`)
}

