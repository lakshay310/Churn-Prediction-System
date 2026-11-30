/**
 * PredictionCard.jsx
 * ------------------
 * ChurnGuard AI Individual Prediction Result Card.
 * Displays customer identity, probability gauge, risk tier,
 * connection details, retention status, and direct profile navigation.
 */

import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight, AlertTriangle, CheckCircle, AlertCircle,
  Sparkles, Wifi, Shield
} from 'lucide-react'
import ChurnGauge from './ChurnGauge'
import './PredictionCard.css'

const RISK_ICONS = {
  HIGH:   <AlertTriangle size={13} />,
  MEDIUM: <AlertCircle size={13} />,
  LOW:    <CheckCircle size={13} />,
}

const PredictionCard = ({ customer }) => {
  const navigate = useNavigate()

  if (!customer) return null

  const {
    id,
    _id,
    customerId,
    customer_id,
    name             = 'Account Holder',
    gender           = '—',
    tenure           = 0,
    contract         = 'Month-to-month',
    monthlyCharges,
    monthly_charges,
    churnProbability,
    riskLevel        = 'LOW',
    prediction       = 'No',
    retentionRecommendation,
    retentionStatus,
  } = customer

  const risk = (riskLevel || 'LOW').toUpperCase()
  const prob = churnProbability != null ? Number(churnProbability) : 0
  const monthly = monthlyCharges ?? monthly_charges ?? 0
  const displayId = customerId || customer_id || id || _id
  const targetId  = id || _id || customerId || customer_id
  const recService = retentionRecommendation?.recommendedService || (risk === 'HIGH' ? 'Fiber Care & Contract Lock' : 'Loyalty Account Optimization')
  const status = retentionStatus || retentionRecommendation?.retentionStatus || 'PENDING'

  return (
    <div className={`prediction-card risk-border-${risk.toLowerCase()}`}>
      {/* Header */}
      <div className="pcard-header">
        <div className="pcard-avatar">
          {(name || displayId || '?').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
        </div>
        <div className="pcard-info">
          <h3 className="pcard-name">{name}</h3>
          <span className="pcard-id">{displayId}</span>
        </div>
        <span className={`badge badge-${risk.toLowerCase()}`}>
          {RISK_ICONS[risk]}
          {risk}
        </span>
      </div>

      {/* Gauge and metrics */}
      <div className="pcard-gauge-wrap">
        <div className="pcard-gauge-col">
          <ChurnGauge probability={prob} size={110} showLabel={false} />
          <span className="pcard-prob-text">{(prob * 100).toFixed(1)}% Churn Risk</span>
        </div>

        <div className="pcard-gauge-meta">
          <div className="pcard-meta-item">
            <span className="meta-label">Prediction</span>
            <span className={`meta-value ${prediction === 'Yes' ? 'text-danger' : 'text-success'}`}>
              {prediction === 'Yes' ? 'Likely to Churn' : 'Likely to Stay'}
            </span>
          </div>

          <div className="pcard-meta-item">
            <span className="meta-label">Tenure</span>
            <span className="meta-value">{tenure} mo</span>
          </div>

          <div className="pcard-meta-item">
            <span className="meta-label">Contract</span>
            <span className="meta-value">{contract}</span>
          </div>

          <div className="pcard-meta-item">
            <span className="meta-label">Monthly Bill</span>
            <span className="meta-value">${Number(monthly).toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* AI Recommendation Peek */}
      <div className="pcard-rec-peek">
        <div className="pcard-rec-title">
          <Sparkles size={12} color="var(--ai-accent)" />
          <span>{recService}</span>
        </div>
        <span className={`badge ${status === 'ACCEPTED' ? 'badge-low' : status === 'OFFERED' ? 'badge-ai' : 'badge-neutral'}`} style={{ fontSize: 10, padding: '2px 6px' }}>
          {status}
        </span>
      </div>

      {/* Action */}
      <button
        className="pcard-action"
        onClick={() => navigate(`/customers/${targetId}`)}
      >
        <span>View Retention Strategy</span>
        <ArrowRight size={14} />
      </button>
    </div>
  )
}

export default PredictionCard
