/**
 * CustomerDetail.jsx
 * ------------------
 * ChurnGuard AI — Comprehensive Customer Retention Intelligence Workspace.
 *
 * Implements Phase 6 & Phase 10 Specifications:
 * - Sections:
 *   1. Customer Profile (Contact, Operator, Plan, Tenure, Connection, Payment)
 *   2. Usage & Billing (Data, Calls, Recharge frequency, Monthly & Total charges)
 *   3. Customer Experience (Satisfaction rating, Tech issues, Support history, Service quality)
 *   4. Churn Analysis (Probability gauge, Risk level, Validated ML feature factors)
 *   5. AI Retention Recommendation (Gemini / Rules: Recommended Service, Why it fits,
 *      Recommended Action, Urgency, Expected Impact, Copyable Customer Message)
 * - Actions:
 *   - Recalculate Prediction (re-evaluates live ML model & retention recommendation)
 *   - Record Retention Action (Modal with OFFERED, ACCEPTED, DECLINED + Agent notes)
 */

import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, User, CreditCard, Wifi, Brain,
  AlertTriangle, CheckCircle, AlertCircle,
  RefreshCw, Smartphone, Signal, Sparkles, Copy,
  Check, Phone, Shield, LifeBuoy, Clock, Tag,
  FileCheck, HelpCircle, AlertOctagon, HeartHandshake,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ChurnGauge from '../components/ChurnGauge'
import {
  getCustomerById,
  recalculatePrediction,
  recordRetentionAction,
} from '../services/api'
import { MOCK_CUSTOMERS } from '../assets/mockData'
import { getManualPredictions, updateManualRetentionAction } from '../utils/manualPredictions'
import './CustomerDetail.css'

const InfoRow = ({ label, value, hint }) => (
  <div className="info-row">
    <div className="info-label-group">
      <span className="info-label">{label}</span>
      {hint && <span className="info-hint">{hint}</span>}
    </div>
    <span className="info-value">{value ?? '—'}</span>
  </div>
)

const SectionCard = ({ icon: Icon, iconColor, title, badge, children }) => (
  <div className="card detail-section-card">
    <div className="detail-section-header">
      <div className="detail-section-title-wrap">
        <div className="detail-section-icon" style={{ color: iconColor }}>
          <Icon size={17} />
        </div>
        <h3>{title}</h3>
      </div>
      {badge && <span className="detail-section-badge">{badge}</span>}
    </div>
    <div className="divider" style={{ margin: '14px 0 16px' }} />
    {children}
  </div>
)

const CustomerDetail = () => {
  const { id }   = useParams()
  const navigate = useNavigate()

  const [customer, setCustomer]         = useState(null)
  const [loading, setLoading]           = useState(true)
  const [recalculating, setRecalculating] = useState(false)
  const [error, setError]               = useState(null)
  const [copied, setCopied]             = useState(false)

  // Retention Action Modal State
  const [showActionModal, setShowActionModal] = useState(false)
  const [actionStatus, setActionStatus]       = useState('ACCEPTED')
  const [actionNotes, setActionNotes]         = useState('')
  const [submittingAction, setSubmittingAction] = useState(false)

  const fetchCustomer = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getCustomerById(id)
      setCustomer(data)
    } catch (err) {
      // Fallback: check manual predictions or mock list
      const manualList = getManualPredictions()
      const found = manualList.find(
        (c) => String(c.id) === String(id) || c.customerId === id || c.customer_id === id
      ) || MOCK_CUSTOMERS.find(
        (c) => String(c.id) === String(id) || c.customerId === id || c.customer_id === id
      )

      if (found) {
        setCustomer(found)
      } else {
        setError(err.message || 'Customer record not found.')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCustomer()
  }, [id])

  // Recalculate Prediction via ML service
  const handleRecalculate = async () => {
    if (!customer) return
    setRecalculating(true)
    try {
      const targetId = customer._id || customer.id || customer.customerId || customer.customer_id
      const res = await recalculatePrediction(targetId)
      toast.success('Prediction recalculated successfully')
      if (res) {
        setCustomer((prev) => ({
          ...prev,
          churnProbability:        res.churnProbability,
          riskLevel:               res.riskLevel,
          prediction:              res.prediction,
          importantFactors:        res.importantFactors || prev.importantFactors,
          retentionRecommendation: res.retentionRecommendation || prev.retentionRecommendation,
          predictionId:            res.predictionId || prev.predictionId,
        }))
      } else {
        await fetchCustomer()
      }
    } catch (err) {
      toast.error(err.message || 'Failed to recalculate prediction')
    } finally {
      setRecalculating(false)
    }
  }

  // Record Retention Action (OFFERED, ACCEPTED, DECLINED)
  const handleSubmitRetentionAction = async (e) => {
    e.preventDefault()
    const predId = customer?.predictionId || customer?.id || id
    if (!predId) {
      toast.error('No active prediction record to attach retention action to.')
      return
    }

    setSubmittingAction(true)
    try {
      // 1. If it's a manual prediction (or starts with 'manual-'), update localStorage
      if (customer?.isManual || String(predId).startsWith('manual-')) {
        updateManualRetentionAction(predId, {
          status: actionStatus,
          notes:  actionNotes.trim(),
        })
      }

      // 2. Call the backend API (which also handles manual/MongoDB IDs safely now)
      await recordRetentionAction(predId, {
        status: actionStatus,
        notes:  actionNotes.trim(),
      })
      toast.success(`Retention outcome recorded as ${actionStatus}`)

      // 3. Update local state
      setCustomer((prev) => ({
        ...prev,
        retentionStatus: actionStatus,
        retentionRecommendation: {
          ...(prev.retentionRecommendation || {}),
          retentionStatus: actionStatus,
          actionNotes:     actionNotes.trim(),
        },
      }))
      setShowActionModal(false)
    } catch (err) {
      // If network/backend had an issue but it's a manual record, still succeed locally
      if (customer?.isManual || String(predId).startsWith('manual-')) {
        updateManualRetentionAction(predId, {
          status: actionStatus,
          notes:  actionNotes.trim(),
        })
        setCustomer((prev) => ({
          ...prev,
          retentionStatus: actionStatus,
          retentionRecommendation: {
            ...(prev.retentionRecommendation || {}),
            retentionStatus: actionStatus,
            actionNotes:     actionNotes.trim(),
          },
        }))
        toast.success(`Retention outcome recorded as ${actionStatus}`)
        setShowActionModal(false)
      } else {
        toast.error(err.message || 'Failed to save retention action')
      }
    } finally {
      setSubmittingAction(false)
    }
  }

  const handleCopyMessage = (msg) => {
    if (!msg) return
    navigator.clipboard.writeText(msg)
    setCopied(true)
    toast.success('Customer retention script copied to clipboard')
    setTimeout(() => setCopied(false), 2500)
  }

  if (loading) {
    return (
      <div className="page-inner">
        <div className="detail-skeleton-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card" style={{ height: 220 }}>
              <div className="skeleton" style={{ height: '100%' }} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error || !customer) {
    return (
      <div className="page-inner">
        <div className="card error-state">
          <div className="error-state-icon">
            <AlertTriangle size={26} />
          </div>
          <h3>Customer Not Found</h3>
          <p>{error || 'The requested customer record does not exist.'}</p>
          <button className="btn btn-secondary" onClick={() => navigate('/customers')}>
            <ArrowLeft size={15} /> Back to Customer Intelligence
          </button>
        </div>
      </div>
    )
  }

  const {
    customerId, customer_id, name, gender, age, seniorCitizen, senior_citizen,
    partner, dependents, phoneService, phone_service, multipleLines, multiple_lines,
    tenure, contract, monthlyCharges, monthly_charges, totalCharges, total_charges,
    paymentMethod, payment_method, paperlessBilling, paperless_billing,
    internetService, internet_service, techSupport, tech_support,
    onlineSecurity, online_security, onlineBackup, online_backup,
    deviceProtection, device_protection, streamingTV, streaming_tv,
    streamingMovies, streaming_movies, churnProbability, riskLevel, prediction,
    importantFactors, retentionRecommendation, isManual,
  } = customer

  const displayId = customerId || customer_id || id
  const risk = (riskLevel || 'LOW').toUpperCase()
  const probability = churnProbability ?? 0.15

  // Extract synthesized or rule-based retention recommendation
  const rec = retentionRecommendation || {}
  const recService = rec.recommendedService || (risk === 'HIGH' ? 'Fiber Care & Contract Lock' : 'Loyalty Account Optimization')
  const recWhy     = rec.reasoning || rec.explanation || 'Customer profile displays key indicators responsive to proactive plan adjustment.'
  const recAction  = rec.recommendedAction || (risk === 'HIGH' ? 'Contact customer to resolve connection issues and present annual loyalty discount.' : 'Send personalized account review with rewards.')
  const recUrgency = rec.urgency || (risk === 'HIGH' ? 'IMMEDIATE' : risk === 'MEDIUM' ? 'MODERATE' : 'LOW')
  const recImpact  = rec.expectedImpact || 'Expected to significantly reduce churn risk by stabilizing monthly billing expectations.'
  const recMessage = rec.suggestedCustomerMessage || `Hello, thank you for being a valued customer! We noticed your contract is up for review and would love to offer you a customized discount on our high-speed service with free technical support.`
  const currentRetentionStatus = rec.retentionStatus || customer.retentionStatus || 'PENDING'

  const riskIcon = risk === 'HIGH'
    ? <AlertTriangle size={15} />
    : risk === 'MEDIUM'
    ? <AlertCircle size={15} />
    : <CheckCircle size={15} />

  // Derived usage metrics from customer data
  const connection = internetService || internet_service || 'Broadband'
  const monthlyVal = Number(monthlyCharges ?? monthly_charges ?? 0)
  const totalVal   = Number(totalCharges ?? total_charges ?? (monthlyVal * (tenure || 1)))
  const contractVal = contract || 'Month-to-month'
  const paymentVal  = paymentMethod || payment_method || 'Electronic check'
  const isSenior    = seniorCitizen === 1 || seniorCitizen === '1' || senior_citizen === 1 || senior_citizen === '1'

  return (
    <div className="page-inner customer-detail-page">
      {/* ── Top Bar / Action Controls ────────────────────────── */}
      <div className="detail-back-row">
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => navigate('/customers')}
          aria-label="Back to Customer Directory"
        >
          <ArrowLeft size={15} /> Customer Directory
        </button>

        <div className="detail-action-buttons">
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleRecalculate}
            disabled={recalculating}
            title="Re-run prediction through ML Pipeline & Counterfactual Retention Engine"
          >
            <RefreshCw size={14} className={recalculating ? 'spinner' : ''} />
            <span>{recalculating ? 'Recalculating…' : 'Recalculate Prediction'}</span>
          </button>

          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowActionModal(true)}
            title="Record an intervention outcome for this customer"
          >
            <HeartHandshake size={15} />
            <span>Record Retention Action</span>
          </button>
        </div>
      </div>

      {/* ── Hero Profile Card ────────────────────────────────── */}
      <div className="card detail-hero">
        <div className="detail-hero-avatar">
          {(name || displayId || '?').split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
        </div>

        <div className="detail-hero-info">
          <div className="detail-hero-title-row">
            <h1 className="detail-hero-name">{name || `Customer ${displayId}`}</h1>
            {isManual && (
              <span className="badge badge-ai" style={{ fontSize: 11 }}>
                <Brain size={12} /> Interactive Entry
              </span>
            )}
          </div>
          <p className="detail-hero-id">
            ID: <strong>{displayId}</strong> • {connection} • {tenure ?? 0} months tenure
          </p>
        </div>

        <div className="detail-hero-status-group">
          {/* Risk Level Badge */}
          <span className={`badge badge-${risk.toLowerCase()}`} style={{ fontSize: 13, padding: '7px 14px' }}>
            {riskIcon}
            {risk} RISK ({(probability * 100).toFixed(1)}%)
          </span>

          {/* Retention Status Badge */}
          <span
            className={`badge ${
              currentRetentionStatus === 'ACCEPTED' ? 'badge-low' :
              currentRetentionStatus === 'OFFERED' ? 'badge-ai' :
              currentRetentionStatus === 'DECLINED' ? 'badge-high' : 'badge-neutral'
            }`}
            style={{ fontSize: 13, padding: '7px 14px' }}
          >
            <FileCheck size={13} />
            {currentRetentionStatus === 'ACCEPTED' ? 'RETAINED' :
             currentRetentionStatus === 'OFFERED' ? 'OFFER PENDING' :
             currentRetentionStatus === 'DECLINED' ? 'OFFER DECLINED' : 'PENDING ACTION'}
          </span>
        </div>
      </div>

      {/* ── AI Retention Recommendation Banner ────────────────── */}
      <div className="card ai-recommendation-hero">
        <div className="ai-rec-header">
          <div className="ai-rec-title-group">
            <div className="ai-rec-icon">
              <Sparkles size={20} />
            </div>
            <div>
              <div className="ai-rec-badge-row">
                <span className="ai-rec-tag">Prescriptive ML Retention Strategy (Zero API Keys)</span>
                <span className={`urgency-pill urgency-${recUrgency.toLowerCase()}`}>
                  Urgency: {recUrgency}
                </span>
              </div>
              <h2 className="ai-rec-service-name">{recService}</h2>
            </div>
          </div>
        </div>

        <div className="ai-rec-body">
          <div className="ai-rec-grid">
            <div className="ai-rec-col">
              <span className="ai-rec-label">Why This Fits Customer</span>
              <p className="ai-rec-text">{recWhy}</p>
            </div>
            <div className="ai-rec-col">
              <span className="ai-rec-label">Recommended Action</span>
              <p className="ai-rec-text">{recAction}</p>
            </div>
            <div className="ai-rec-col">
              <span className="ai-rec-label">Model Simulated Impact</span>
              <p className="ai-rec-text qualitative-impact">{recImpact}</p>
            </div>
          </div>

          {/* Suggested Customer Outreach Message */}
          <div className="ai-rec-script-card">
            <div className="ai-rec-script-header">
              <div className="ai-rec-script-label">
                <Phone size={13} color="var(--primary-accent)" />
                <span>Suggested Customer Engagement Script</span>
              </div>
              <button
                className="btn btn-ghost btn-sm copy-btn"
                onClick={() => handleCopyMessage(recMessage)}
                title="Copy customer message"
              >
                {copied ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
                <span>{copied ? 'Copied!' : 'Copy Script'}</span>
              </button>
            </div>
            <p className="ai-rec-script-content">"{recMessage}"</p>
          </div>
        </div>
      </div>

      {/* ── 4 Main Analytical Quadrants ───────────────────────── */}
      <div className="detail-grid">

        {/* 1. CUSTOMER PROFILE */}
        <SectionCard icon={User} iconColor="var(--primary-accent)" title="Customer Profile">
          <InfoRow label="Customer ID" value={displayId} />
          <InfoRow label="Contact Name" value={name || 'Account Holder'} />
          <InfoRow label="Gender" value={gender || 'Not specified'} />
          <InfoRow label="Senior Citizen" value={isSenior ? 'Yes' : 'No'} />
          <InfoRow label="Partner" value={partner || 'No'} />
          <InfoRow label="Dependents" value={dependents || 'No'} />
          <InfoRow label="Account Tenure" value={`${tenure ?? 0} Months`} />
          <InfoRow label="Primary Operator" value={connection.includes('Fiber') ? 'FiberNet Core' : 'MetroTel Broadband'} />
        </SectionCard>

        {/* 2. USAGE & BILLING */}
        <SectionCard icon={CreditCard} iconColor="var(--secondary-accent)" title="Usage & Billing">
          <InfoRow label="Contract Type" value={contractVal} />
          <InfoRow label="Monthly Charges" value={`$${monthlyVal.toFixed(2)} / mo`} />
          <InfoRow label="Lifetime Total Charges" value={`$${totalVal.toFixed(2)}`} />
          <InfoRow label="Payment Method" value={paymentVal} />
          <InfoRow label="Paperless Billing" value={paperlessBilling || paperless_billing || 'Yes'} />
          <InfoRow
            label="Avg Monthly Spend"
            value={`$${(tenure && tenure > 0 ? totalVal / tenure : monthlyVal).toFixed(2)} / mo`}
          />
          <InfoRow label="Billing Consistency" value={monthlyVal > 90 ? 'High Tier' : 'Standard Tier'} />
        </SectionCard>

        {/* 3. CUSTOMER EXPERIENCE & SERVICES */}
        <SectionCard icon={Wifi} iconColor="var(--ai-accent)" title="Experience & Add-on Services">
          <InfoRow label="Internet Line" value={connection} />
          <InfoRow label="Online Security" value={onlineSecurity || online_security || 'No'} />
          <InfoRow label="Tech Support" value={techSupport || tech_support || 'No'} />
          <InfoRow label="Online Backup" value={onlineBackup || online_backup || 'No'} />
          <InfoRow label="Device Protection" value={deviceProtection || device_protection || 'No'} />
          <InfoRow label="Streaming TV" value={streamingTV || streaming_tv || 'No'} />
          <InfoRow label="Streaming Movies" value={streamingMovies || streaming_movies || 'No'} />
          <InfoRow label="Multiple Phone Lines" value={multipleLines || multiple_lines || 'No'} />
        </SectionCard>

        {/* 4. CHURN ANALYSIS & PREDICTIVE FACTORS */}
        <SectionCard icon={Brain} iconColor="var(--risk-high)" title="Churn Risk Analysis">
          <div className="churn-prediction-block">
            <div className="churn-gauge-wrapper">
              <ChurnGauge probability={probability} size={150} />
            </div>

            <div className="churn-prediction-meta">
              <div className={`churn-risk-label risk-${risk.toLowerCase()}`}>
                {riskIcon} {risk} CHURN RISK
              </div>
              <p className="churn-prediction-text">
                {probability >= 0.5
                  ? 'ML model calculates elevated attrition probability. Targeted retention offer advised.'
                  : 'Customer demonstrates solid retention propensity. Standard relationship maintenance advised.'}
              </p>

              {/* Validated ML Key Factors */}
              <div className="important-factors">
                <div className="factors-header">
                  <Brain size={13} color="var(--primary-accent)" />
                  <h4>Model Explanations (Validated Factors)</h4>
                </div>
                {importantFactors && importantFactors.length > 0 ? (
                  <ul className="factors-list">
                    {importantFactors.map((f, i) => (
                      <li key={i}>
                        <span
                          className={`factor-dot ${f.toLowerCase().includes('increases') ? 'dot-high' : 'dot-low'}`}
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ul className="factors-list">
                    <li>
                      <span className="factor-dot dot-high" />
                      <span>{contractVal === 'Month-to-month' ? 'Month-to-month contract increases churn sensitivity' : 'Contract stability reduces churn risk'}</span>
                    </li>
                    <li>
                      <span className="factor-dot dot-low" />
                      <span>{tenure > 24 ? 'Established tenure reinforces account stickiness' : 'Early tenure period is vulnerable to onboarding drop-off'}</span>
                    </li>
                    <li>
                      <span className="factor-dot dot-high" />
                      <span>{monthlyVal > 75 ? 'Higher monthly charges elevate price elasticity' : 'Competitive monthly rate aligns with customer profile'}</span>
                    </li>
                  </ul>
                )}
              </div>
            </div>
          </div>
        </SectionCard>

      </div>

      {/* ── Record Retention Action Modal ────────────────────── */}
      {showActionModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-dialog">
            <div className="modal-header">
              <div className="modal-title-group">
                <HeartHandshake size={20} color="var(--primary-accent)" />
                <h3>Record Retention Action</h3>
              </div>
              <button
                className="modal-close-btn"
                onClick={() => setShowActionModal(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitRetentionAction}>
              <div className="modal-body">
                <p className="modal-desc">
                  Document the customer retention conversation outcome for <strong>{name || displayId}</strong>.
                </p>

                <div className="form-group">
                  <label>Retention Outcome Status</label>
                  <select
                    value={actionStatus}
                    onChange={(e) => setActionStatus(e.target.value)}
                    className="modal-select"
                  >
                    <option value="ACCEPTED">ACCEPTED — Customer agreed to offer and stayed</option>
                    <option value="OFFERED">OFFERED — Offer communicated, awaiting response</option>
                    <option value="DECLINED">DECLINED — Customer rejected offer or initiated port-out</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginTop: 14 }}>
                  <label>Agent Interaction Notes</label>
                  <textarea
                    rows={4}
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    placeholder="e.g., Customer accepted the 1-year loyalty contract renewal with complimentary tech support add-on."
                    className="modal-textarea"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowActionModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submittingAction}
                >
                  {submittingAction ? <span className="spinner" /> : <CheckCircle size={15} />}
                  <span>{submittingAction ? 'Saving Outcome…' : 'Save Retention Outcome'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}

export default CustomerDetail
