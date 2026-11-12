/**
 * geminiService.js
 * ----------------
 * AI Retention Engine for ChurnGuard AI.
 *
 * Pipeline Stage:
 * Python ML Model -> Churn Probability & Risk Tier -> Gemini AI -> Actionable Retention Strategy
 *
 * Implements:
 * 1. Google Gemini 1.5 Flash structured synthesis when GEMINI_API_KEY is configured.
 * 2. High-precision Telecom Retention Rules Engine as an intelligent, deterministic fallback.
 * 3. Schema validation to guarantee safe, crash-proof responses.
 */

const axios = require('axios')

const GEMINI_API_TIMEOUT_MS = 8000

/**
 * Generate a personalized retention recommendation for a customer.
 *
 * @param {object} customer - Customer profile data
 * @param {object} mlResult - { churnProbability, riskLevel, prediction, importantFactors }
 * @returns {Promise<object>} - Validated retention recommendation object
 */
async function generateRetentionRecommendation(customer = {}, mlResult = {}) {
  const apiKey = process.env.GEMINI_API_KEY

  if (apiKey && apiKey.trim() !== '' && apiKey !== 'your_gemini_api_key_here') {
    try {
      const geminiRec = await callGeminiAPI(customer, mlResult, apiKey)
      if (isValidRecommendation(geminiRec)) {
        return {
          ...geminiRec,
          source: 'gemini',
        }
      }
    } catch (err) {
      console.warn(`  [GeminiService] Gemini call failed (${err.message}) — using rules engine fallback.`)
    }
  }

  // Graceful deterministic fallback adhering to Phase 10 decision principles
  return generateRuleBasedRecommendation(customer, mlResult)
}

/**
 * Call Google Gemini 1.5 Flash via REST API with strict JSON mode.
 */
async function callGeminiAPI(customer, mlResult, apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`

  const prompt = `
You are the Chief Retention Strategist for a major telecommunications operator powering the ChurnGuard AI platform.
Analyze this customer profile and their machine learning churn assessment, then generate a concrete retention recommendation.

CUSTOMER PROFILE:
- Customer ID: ${customer.customerId || customer.customer_id || 'Unknown'}
- Tenure: ${customer.tenure ?? 0} months
- Monthly Bill: $${customer.monthlyCharges ?? customer.monthly_charges ?? 0}
- Total Charges: $${customer.totalCharges ?? customer.total_charges ?? 0}
- Contract Type: ${customer.contract || 'Month-to-month'}
- Internet Service: ${customer.internetService || customer.internet_service || 'None'}
- Tech Support: ${customer.techSupport || customer.tech_support || 'No'}
- Online Security: ${customer.onlineSecurity || customer.online_security || 'No'}
- Streaming Services: TV=${customer.streamingTv || customer.streaming_tv || 'No'}, Movies=${customer.streamingMovies || customer.streaming_movies || 'No'}
- Payment Method: ${customer.paymentMethod || customer.payment_method || 'Unknown'}
- Paperless Billing: ${customer.paperlessBilling || customer.paperless_billing || 'No'}

ML RISK ASSESSMENT:
- Churn Probability: ${(mlResult.churnProbability * 100).toFixed(1)}%
- Risk Tier: ${mlResult.riskLevel || 'MEDIUM'}
- Key Risk Drivers Identified by Model: ${(mlResult.importantFactors || []).join('; ') || 'Tenure and contract factors'}

DECISION PRINCIPLES:
1. If technical support is missing or customer has fiber without support, prioritize network troubleshooting or complimentary tech support.
2. If monthly bill is high and contract is Month-to-Month with high churn risk, propose a tailored 1-year contract lock with a cost-saving discount.
3. If tenure is long (>= 36 months), acknowledge loyalty with VIP rewards or complimentary streaming add-ons.
4. If churn risk is LOW (< 40%), avoid expensive discounts; suggest a proactive satisfaction check-in.
5. NEVER fabricate real pricing or unavailable plan names. Keep impact qualitative unless grounded.

Respond ONLY with a valid JSON object matching this exact schema:
{
  "recommendedService": "Short title of the proposed retention package or service (e.g. 'Fiber Care & Priority Tech Bundle')",
  "reasoning": "Clear 2-3 sentence explanation connecting customer profile drivers to this offer",
  "recommendedAction": "Specific step for the retention agent to execute immediately",
  "urgency": "HIGH" | "MEDIUM" | "LOW",
  "expectedImpact": "Qualitative expected outcome on customer relationship and churn risk",
  "suggestedCustomerMessage": "A professional, empathetic, ready-to-send SMS or email snippet addressing the customer directly"
}
`

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  }

  const response = await axios.post(url, payload, {
    headers: { 'Content-Type': 'application/json' },
    timeout: GEMINI_API_TIMEOUT_MS,
  })

  const rawText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!rawText) throw new Error('Empty response from Gemini API')

  return JSON.parse(rawText)
}

/**
 * Validate that recommendation object contains all required fields.
 */
function isValidRecommendation(rec) {
  return (
    rec &&
    typeof rec.recommendedService === 'string' &&
    typeof rec.reasoning === 'string' &&
    typeof rec.recommendedAction === 'string' &&
    ['HIGH', 'MEDIUM', 'LOW'].includes(rec.urgency) &&
    typeof rec.expectedImpact === 'string' &&
    typeof rec.suggestedCustomerMessage === 'string'
  )
}

/**
 * Expert domain rules engine following exact Phase 10 telecom retention principles.
 */
function generateRuleBasedRecommendation(customer = {}, mlResult = {}) {
  const tenure = Number(customer.tenure ?? customer.tenure_months ?? 0)
  const monthly = Number(customer.monthlyCharges ?? customer.monthly_charges ?? 0)
  const contract = (customer.contract || '').toLowerCase()
  const techSupport = (customer.techSupport || customer.tech_support || '').toLowerCase()
  const internet = (customer.internetService || customer.internet_service || '').toLowerCase()
  const prob = Number(mlResult.churnProbability ?? 0.5)
  const risk = mlResult.riskLevel || (prob >= 0.7 ? 'HIGH' : prob >= 0.4 ? 'MEDIUM' : 'LOW')

  // Principle 1: Low-risk customers — avoid expensive margin-eroding discounts
  if (risk === 'LOW') {
    return {
      recommendedService: 'Loyalty Check-In & Service Satisfaction Survey',
      reasoning: `Customer exhibits low churn likelihood (${(prob * 100).toFixed(1)}%). Account stability is solid; proactive engagement reinforces retention without margin-reducing discounts.`,
      recommendedAction: 'Send automated quarterly satisfaction pulse check and VIP customer service contact card.',
      urgency: 'LOW',
      expectedImpact: 'Reinforces positive brand affinity and early detection of emerging service friction.',
      suggestedCustomerMessage: 'Thank you for choosing us! We appreciate your business and want to ensure everything is running smoothly. Reply HELP anytime for priority assistance.',
      retentionStatus: 'PENDING',
      source: 'rules_engine',
    }
  }

  // Principle 2: High churn risk with Month-to-Month contract and high bill
  if (risk === 'HIGH' && contract.includes('month') && monthly >= 65) {
    return {
      recommendedService: '12-Month Contract Lock with 15% Loyalty Rate Guarantee',
      reasoning: `Customer is on a flexible month-to-month contract paying $${monthly.toFixed(2)}/mo, which is the strongest driver of imminent churn. Transitioning to an annual agreement with guaranteed rate stability eliminates immediate competitor switching.`,
      recommendedAction: 'Offer a 15% monthly rate reduction in exchange for converting to a 1-year service agreement.',
      urgency: 'HIGH',
      expectedImpact: 'Secures contract commitment and mitigates the primary vulnerability of month-to-month attrition.',
      suggestedCustomerMessage: `We want to reward your loyalty! Lock in your current high-speed plan with a guaranteed 15% discount for the next 12 months with our Annual Saver plan.`,
      retentionStatus: 'PENDING',
      source: 'rules_engine',
    }
  }

  // Principle 3: Internet customers lacking technical support or online security
  if (internet.includes('fiber') && (techSupport === 'no' || techSupport === 'no internet service')) {
    return {
      recommendedService: 'Complimentary Fiber Care & Priority Technical Support',
      reasoning: `Customer subscribes to premium fiber optic broadband but lacks dedicated tech support. High-speed users experiencing unaddressed micro-outages or setup issues churn rapidly without technical intervention.`,
      recommendedAction: 'Enroll customer in 3 months of complimentary 24/7 dedicated technical support and conduct a proactive line test.',
      urgency: 'HIGH',
      expectedImpact: 'Resolves latent connectivity dissatisfaction and builds confidence in network reliability.',
      suggestedCustomerMessage: 'We have noticed you do not have Fiber Care enabled. We are giving you 3 months of free 24/7 priority support to ensure your network speeds are always optimal.',
      retentionStatus: 'PENDING',
      source: 'rules_engine',
    }
  }

  // Principle 4: Long-tenure customers in medium/high risk tier
  if (tenure >= 36) {
    return {
      recommendedService: 'VIP Tenured Customer Appreciation Rewards Pack',
      reasoning: `Customer has been with the provider for ${tenure} months (${(tenure / 12).toFixed(1)} years). Losing an established account represents high lifetime value loss. Recognition of tenure with premium loyalty perks restores brand goodwill.`,
      recommendedAction: 'Dispatch an account executive appreciation offer with a free streaming package upgrade or device protection waiver.',
      urgency: 'MEDIUM',
      expectedImpact: 'Re-establishes customer emotional investment and reduces sensitivity to minor pricing differentials.',
      suggestedCustomerMessage: `You have been a valued member for over ${(tenure / 12).toFixed(0)} years! As our thank you, enjoy a complimentary streaming upgrade on us for the next 6 months.`,
      retentionStatus: 'PENDING',
      source: 'rules_engine',
    }
  }

  // Principle 5: Standard High/Medium Risk default
  return {
    recommendedService: 'Optimized Value Plan with Digital Security Suite',
    reasoning: `Predicted churn probability is ${(prob * 100).toFixed(1)}% (${risk} Risk). Rebalancing account services and bundling comprehensive digital security creates greater utility per dollar spent.`,
    recommendedAction: 'Review plan usage metrics with customer and offer a bundled digital protection package with account rate review.',
    urgency: risk === 'HIGH' ? 'HIGH' : 'MEDIUM',
    expectedImpact: 'Enhances perceived value and deters switching to competing standard plans.',
    suggestedCustomerMessage: 'We are reaching out to make sure your current package matches your everyday needs. Contact our care team today for an exclusive plan optimization review.',
    retentionStatus: 'PENDING',
    source: 'rules_engine',
  }
}

module.exports = {
  generateRetentionRecommendation,
  generateRuleBasedRecommendation,
}
