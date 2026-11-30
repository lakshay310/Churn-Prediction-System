/**
 * manualPredictions.js
 * Lightweight localStorage store for customers predicted via the Manual Prediction form.
 * No Redux — just simple get/add/clear helpers used by multiple pages.
 */

const KEY = 'churn_manual_predictions'

/** Load all manually predicted customers */
export const getManualPredictions = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

/** Save a new manually predicted customer record */
export const saveManualPrediction = (customer) => {
  const existing = getManualPredictions()
  // De-duplicate by customerId
  const filtered = existing.filter((c) => c.customerId !== customer.customerId)
  const updated  = [customer, ...filtered]
  localStorage.setItem(KEY, JSON.stringify(updated))
  return updated
}

/** Update retention action status & notes for a manual prediction */
export const updateManualRetentionAction = (targetId, { status, notes }) => {
  const existing = getManualPredictions()
  const updated = existing.map((c) => {
    const matches =
      String(c.id) === String(targetId) ||
      c.customerId === targetId ||
      c.customer_id === targetId ||
      String(c.predictionId) === String(targetId)

    if (matches) {
      return {
        ...c,
        retentionStatus: status,
        retentionRecommendation: {
          ...(c.retentionRecommendation || {}),
          retentionStatus: status,
          actionNotes: notes,
        },
      }
    }
    return c
  })
  localStorage.setItem(KEY, JSON.stringify(updated))
  return updated
}

/** Remove all manually saved predictions */
export const clearManualPredictions = () => {
  localStorage.removeItem(KEY)
}
