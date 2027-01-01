/**
 * PredictionResults.jsx
 * ---------------------
 * ChurnGuard AI — Prediction Results & Attrition Intelligence Workspace.
 *
 * Implements Phase 8 Specifications:
 * - Aggregates real backend database predictions and interactive manual evaluations.
 * - Auto-opens guided 5-step wizard when '?mode=new' query param is detected.
 * - Summary KPI cards for High, Medium, Low risk tiers and average churn probability.
 * - Filter tabs for active triage by risk severity.
 * - Direct links to customer retention dossiers.
 */

import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle, AlertCircle, CheckCircle, TrendingDown,
  Brain, Sparkles, Filter, RefreshCw, Plus, Users, Search,
  Activity
} from 'lucide-react'
import PredictionCard from '../components/PredictionCard'
import ManualPredictionForm from '../components/ManualPredictionForm'
import { getPredictions } from '../services/api'
import { getManualPredictions, clearManualPredictions } from '../utils/manualPredictions'
import { MOCK_CUSTOMERS } from '../assets/mockData'
import './PredictionResults.css'

const StatCard = ({ icon: Icon, color, bg, border, label, value, sub }) => (
  <div className="pred-stat-card" style={{ borderColor: border }}>
    <div className="pred-stat-icon" style={{ background: bg, color }}>
      <Icon size={20} />
    </div>
    <div className="pred-stat-body">
      <div className="pred-stat-value" style={{ color }}>{value}</div>
      <div className="pred-stat-label">{label}</div>
      {sub && <div className="pred-stat-sub">{sub}</div>}
    </div>
  </div>
)

const RISK_FILTERS = ['ALL', 'HIGH', 'MEDIUM', 'LOW']

const PredictionResults = () => {
  const [searchParams, setSearchParams] = useSearchParams()

  const [dbPredictions, setDbPredictions] = useState([])
  const [manual, setManual]               = useState(() => getManualPredictions())
  const [loading, setLoading]             = useState(true)
  const [searchQuery, setSearchQuery]     = useState('')
  const [riskFilter, setRiskFilter]       = useState('ALL')
  const [showManualForm, setShowManualForm] = useState(() => searchParams.get('mode') === 'new')

  // Load predictions from backend and merge with local manual entries
  const fetchAllPredictions = async () => {
    setLoading(true)
    try {
      const res = await getPredictions({ limit: 100 })
      const list = res?.predictions || []
      setDbPredictions(list)
    } catch {
      // Backend offline or no db records — fall back to empty
      setDbPredictions([])
    } finally {
      setLoading(false)
      setManual(getManualPredictions())
    }
  }

  useEffect(() => {
    fetchAllPredictions()
  }, [])

  // Listen to mode=new search param
  useEffect(() => {
    if (searchParams.get('mode') === 'new') {
      setShowManualForm(true)
    }
  }, [searchParams])

  const handleCloseWizard = () => {
    setShowManualForm(false)
    if (searchParams.get('mode') === 'new') {
      searchParams.delete('mode')
      setSearchParams(searchParams, { replace: true })
    }
    setManual(getManualPredictions())
  }

  const handleClearManual = () => {
    clearManualPredictions()
    setManual([])
  }

  // Combine DB predictions and manual predictions (deduplicating by customerId)
  const combinedPredictions = React.useMemo(() => {
    const map = new Map()

    // 1. First add manual predictions
    manual.forEach((m) => {
      const key = m.customerId || m.id
      map.set(key, m)
    })

    // 2. Add DB predictions (if not already present)
    dbPredictions.forEach((p) => {
      const custObj = p.customerId && typeof p.customerId === 'object' ? p.customerId : null
      const businessId = p.businessId || custObj?.customerId || p.customerId
      const key = businessId || p.id
      if (!map.has(key)) {
        map.set(key, {
          id: p.customerId && typeof p.customerId !== 'object' ? p.customerId : (custObj?.id || p.id),
          predictionId: p.id,
          customerId: businessId,
          name: p.name || custObj?.name || `Customer ${businessId || ''}`,
          tenure: p.tenure ?? custObj?.tenure ?? 12,
          monthlyCharges: p.monthlyCharges ?? custObj?.monthlyCharges ?? 70,
          contract: p.contract || custObj?.contract || 'Month-to-month',
          internetService: p.internetService || custObj?.internetService,
          churnProbability: p.churnProbability,
          riskLevel: p.riskLevel,
          prediction: p.prediction,
          importantFactors: p.importantFactors || [],
          retentionRecommendation: p.retentionRecommendation || null,
          retentionStatus: p.retentionRecommendation?.retentionStatus || p.retentionStatus || 'PENDING',
        })
      }
    })

    // 3. Fallback to mock customers if completely empty
    if (map.size === 0) {
      MOCK_CUSTOMERS.slice(0, 8).forEach((m) => {
        map.set(m.customerId, m)
      })
    }

    return Array.from(map.values())
  }, [manual, dbPredictions])

  // Filter by search query and risk level
  const filtered = React.useMemo(() => {
    return combinedPredictions.filter((c) => {
      const matchesRisk = riskFilter === 'ALL' || (c.riskLevel || '').toUpperCase() === riskFilter
      const query = searchQuery.toLowerCase().trim()
      const matchesSearch = !query ||
        (c.name || '').toLowerCase().includes(query) ||
        (c.customerId || '').toLowerCase().includes(query)
      return matchesRisk && matchesSearch
    })
  }, [combinedPredictions, riskFilter, searchQuery])

  // Compute aggregate intelligence stats
  const stats = React.useMemo(() => {
    const total = combinedPredictions.length || 1
    const high = combinedPredictions.filter((c) => (c.riskLevel || '').toUpperCase() === 'HIGH').length
    const med  = combinedPredictions.filter((c) => (c.riskLevel || '').toUpperCase() === 'MEDIUM').length
    const low  = combinedPredictions.filter((c) => (c.riskLevel || '').toUpperCase() === 'LOW').length
    const avg  = combinedPredictions.reduce((acc, c) => acc + (c.churnProbability ?? 0), 0) / total
    return { total: combinedPredictions.length, high, med, low, avg }
  }, [combinedPredictions])

  return (
    <div className="page-inner prediction-results-page">
      {/* ── Page Header ───────────────────────────────────────── */}
      <div className="page-header page-header-row">
        <div>
          <h1>Prediction Results & Intelligence</h1>
          <p>Real-time customer attrition assessments powered by In-House Calibrated ML & Prescriptive Retention Modeling</p>
        </div>

        <div className="header-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={fetchAllPredictions}
            disabled={loading}
            title="Refresh latest predictions from database"
          >
            <RefreshCw size={14} className={loading ? 'spinner' : ''} />
            <span>Refresh</span>
          </button>

          {manual.length > 0 && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleClearManual}
              title="Clear cached manual evaluations"
            >
              Clear Manual ({manual.length})
            </button>
          )}

          <button
            id="manual-predict-btn"
            className="btn btn-primary"
            onClick={() => setShowManualForm(true)}
          >
            <Sparkles size={15} />
            <span>New Prediction</span>
          </button>
        </div>
      </div>

      {/* ── Top Highlight Banner ──────────────────────────────── */}
      <div className="pred-hero-banner">
        <div className="pred-hero-banner-left">
          <div className="pred-hero-icon">
            <Brain size={24} />
          </div>
          <div>
            <h3>Predict Churn & Prescribe Retention Actions</h3>
            <p>
              Evaluate individual customer accounts through the calibrated ML pipeline
              with automated prescriptive counterfactual retention recommendations (Zero API Keys).
            </p>
          </div>
        </div>
        <button
          className="btn btn-primary btn-glow"
          onClick={() => setShowManualForm(true)}
        >
          <Plus size={15} /> Run Prediction Wizard
        </button>
      </div>

      {/* ── KPI Aggregate Statistics ──────────────────────────── */}
      <div className="pred-stats-row">
        <StatCard
          icon={TrendingDown}
          color="var(--risk-high)"
          bg="var(--risk-high-bg)"
          border="var(--risk-high-border)"
          label="Avg Churn Risk"
          value={`${(stats.avg * 100).toFixed(1)}%`}
          sub="Across evaluated accounts"
        />
        <StatCard
          icon={AlertTriangle}
          color="var(--risk-high)"
          bg="var(--risk-high-bg)"
          border="var(--risk-high-border)"
          label="High Risk (≥70%)"
          value={stats.high}
          sub="Priority retention targets"
        />
        <StatCard
          icon={AlertCircle}
          color="var(--risk-medium)"
          bg="var(--risk-medium-bg)"
          border="var(--risk-medium-border)"
          label="Medium Risk (40-69%)"
          value={stats.med}
          sub="Early intervention cohort"
        />
        <StatCard
          icon={CheckCircle}
          color="var(--risk-low)"
          bg="var(--risk-low-bg)"
          border="var(--risk-low-border)"
          label="Low Risk (&lt;40%)"
          value={stats.low}
          sub="Retained & loyal accounts"
        />
      </div>

      {/* ── Search & Filter Tabs Toolbar ──────────────────────── */}
      <div className="pred-toolbar">
        <div className="pred-search-box">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            placeholder="Search by customer name or ID…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="pred-filter-tabs">
          {RISK_FILTERS.map((f) => (
            <button
              key={f}
              className={`pred-filter-tab ${riskFilter === f ? 'active' : ''} filter-${f.toLowerCase()}`}
              onClick={() => setRiskFilter(f)}
            >
              {f === 'ALL' ? 'All Accounts' : `${f.charAt(0) + f.slice(1).toLowerCase()} Risk`}
              <span className="tab-count">
                {f === 'ALL'
                  ? combinedPredictions.length
                  : combinedPredictions.filter((c) => (c.riskLevel || '').toUpperCase() === f).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Prediction Cards Grid ─────────────────────────────── */}
      {loading ? (
        <div className="pred-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card" style={{ height: 260 }}>
              <div className="skeleton" style={{ height: '100%' }} />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state card">
          <Brain size={48} style={{ color: 'var(--text-muted)' }} />
          <h3>No matching customer predictions found</h3>
          <p>Try clearing your search query or run a new prediction using the wizard.</p>
          <button className="btn btn-primary" onClick={() => setShowManualForm(true)}>
            <Plus size={15} /> Run Prediction Wizard
          </button>
        </div>
      ) : (
        <div className="pred-grid">
          {filtered.map((customer) => (
            <PredictionCard
              key={customer.id || customer.customerId}
              customer={customer}
            />
          ))}
        </div>
      )}

      {/* ── Guided Multi-Step Prediction Wizard Modal ─────────── */}
      {showManualForm && (
        <ManualPredictionForm
          onClose={handleCloseWizard}
          onPredictionSaved={() => {
            fetchAllPredictions()
          }}
        />
      )}
    </div>
  )
}

export default PredictionResults
