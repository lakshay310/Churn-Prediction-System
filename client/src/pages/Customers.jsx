/**
 * Customers.jsx
 * -------------
 * ChurnGuard AI Customer Directory & Retention Intelligence.
 *
 * Implements Phase 6 Specifications:
 * - Aggregates real backend customer records and manual predictions into a unified database view.
 * - Tabbed segmentation between All Customers and Interactive Manual Entries.
 * - Integrated CustomerTable with multi-filtering (Risk, Connection, Contract), search, and pagination.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users, Brain, UserPlus, UploadCloud, RefreshCw,
  Sparkles, Filter, Trash2
} from 'lucide-react'
import toast from 'react-hot-toast'
import CustomerTable from '../components/CustomerTable'
import { getCustomers } from '../services/api'
import { getManualPredictions, clearManualPredictions } from '../utils/manualPredictions'
import { MOCK_CUSTOMERS } from '../assets/mockData'

const Customers = () => {
  const navigate = useNavigate()

  const [dbCustomers, setDbCustomers]   = useState([])
  const [manual, setManual]             = useState(() => getManualPredictions())
  const [loading, setLoading]           = useState(true)
  const [activeTab, setActiveTab]       = useState('ALL') // 'ALL' | 'MANUAL'

  const fetchCustomerData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getCustomers({ limit: 200 })
      const list = res?.customers || []
      setDbCustomers(list)
    } catch {
      // Backend offline or database empty
      setDbCustomers([])
    } finally {
      setLoading(false)
      setManual(getManualPredictions())
    }
  }, [])

  useEffect(() => {
    fetchCustomerData()
  }, [fetchCustomerData])

  const handleClearManual = () => {
    clearManualPredictions()
    setManual([])
    toast.success('Cleared manual prediction records')
  }

  // Combined dataset: Merge DB customers with manual entries without duplication
  const displayedCustomers = React.useMemo(() => {
    if (activeTab === 'MANUAL') {
      return manual
    }

    const map = new Map()

    // 1. Add manual entries
    manual.forEach((m) => {
      const key = m.customerId || m.id
      map.set(key, m)
    })

    // 2. Add database customers
    dbCustomers.forEach((c) => {
      const key = c.customerId || c._id || c.id
      if (!map.has(key)) {
        map.set(key, {
          id: c._id || c.id,
          customerId: c.customerId,
          name: c.name || `Customer ${c.customerId}`,
          gender: c.gender,
          tenure: c.tenure,
          monthlyCharges: c.monthlyCharges,
          totalCharges: c.totalCharges,
          contract: c.contract,
          internetService: c.internetService,
          churnProbability: c.churnProbability,
          riskLevel: c.riskLevel,
          prediction: c.prediction,
          retentionRecommendation: c.retentionRecommendation || null,
          retentionStatus: c.retentionStatus || 'PENDING',
          isManual: false,
        })
      }
    })

    // 3. If completely empty, provide structured mock accounts
    if (map.size === 0) {
      MOCK_CUSTOMERS.forEach((m) => {
        map.set(m.customerId, m)
      })
    }

    return Array.from(map.values())
  }, [dbCustomers, manual, activeTab])

  return (
    <div className="page-inner">
      {/* ── Page Header ───────────────────────────────────────── */}
      <div className="page-header page-header-row">
        <div>
          <h1>Customer Intelligence Directory</h1>
          <p>Explore customer accounts, attrition probabilities, and active retention recommendations</p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={fetchCustomerData}
            disabled={loading}
            title="Refresh database records"
          >
            <RefreshCw size={14} className={loading ? 'spinner' : ''} />
            <span>Refresh</span>
          </button>

          {manual.length > 0 && activeTab === 'MANUAL' && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleClearManual}
              title="Remove manually entered test profiles"
            >
              <Trash2 size={13} /> Clear Manual
            </button>
          )}

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/upload')}
          >
            <UploadCloud size={14} /> Import CSV
          </button>

          <button
            className="btn btn-primary btn-sm"
            onClick={() => navigate('/predictions?mode=new')}
          >
            <UserPlus size={14} /> New Customer Prediction
          </button>
        </div>
      </div>

      {/* ── Directory Tabs ────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 18, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10 }}>
        <button
          className={`btn btn-sm ${activeTab === 'ALL' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('ALL')}
        >
          <Users size={14} /> All Directory Accounts
          <span style={{
            marginLeft: 6,
            background: 'rgba(255,255,255,0.1)',
            padding: '1px 6px',
            borderRadius: 10,
            fontSize: 11
          }}>
            {activeTab === 'ALL' ? displayedCustomers.length : (dbCustomers.length + manual.length)}
          </span>
        </button>

        <button
          className={`btn btn-sm ${activeTab === 'MANUAL' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('MANUAL')}
        >
          <Brain size={14} /> Interactive Manual Entries
          <span style={{
            marginLeft: 6,
            background: 'rgba(255,255,255,0.1)',
            padding: '1px 6px',
            borderRadius: 10,
            fontSize: 11
          }}>
            {manual.length}
          </span>
        </button>
      </div>

      {/* ── Customer Table Component ──────────────────────────── */}
      <CustomerTable
        customers={displayedCustomers}
        loading={loading}
        showFilters={true}
      />
    </div>
  )
}

export default Customers
