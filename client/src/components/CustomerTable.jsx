/**
 * CustomerTable.jsx
 * -----------------
 * Enterprise Data Table for ChurnGuard AI Customer Records.
 *
 * Implements Phase 6 Specifications:
 * - Columns: Customer, Connection/Operator, Tenure, Monthly Bill, Contract,
 *            Churn Probability, Risk Level, Recommended Service, Retention Status, Actions
 * - Interactive Search, Column Sorting, Multi-Filter (Risk, Connection, Contract), Clear Filters
 * - Pagination controls & responsive layout
 * - Color-coded risk indicators with explicit text
 */

import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Eye,
  ChevronLeft,
  ChevronRight,
  Users,
  Sparkles,
  Filter,
  X,
  Wifi,
  Phone,
  ShieldAlert,
} from 'lucide-react'
import './CustomerTable.css'

const PAGE_SIZES = [10, 20, 50]

const RiskBadge = ({ level }) => {
  if (!level) return <span className="badge badge-neutral">UNANALYZED</span>
  const normalized = level.toUpperCase()
  if (normalized === 'HIGH') {
    return (
      <span className="badge badge-high">
        <span className="risk-dot" style={{ background: 'var(--risk-high)' }} />
        HIGH RISK
      </span>
    )
  }
  if (normalized === 'MEDIUM') {
    return (
      <span className="badge badge-medium">
        <span className="risk-dot" style={{ background: 'var(--risk-medium)' }} />
        MEDIUM RISK
      </span>
    )
  }
  return (
    <span className="badge badge-low">
      <span className="risk-dot" style={{ background: 'var(--risk-low)' }} />
      LOW RISK
    </span>
  )
}

const RetentionStatusBadge = ({ status }) => {
  const norm = (status || 'PENDING').toUpperCase()
  const map = {
    ACCEPTED: { label: 'RETAINED', cls: 'badge-low' },
    OFFERED:  { label: 'OFFER PENDING', cls: 'badge-ai' },
    DECLINED: { label: 'DECLINED', cls: 'badge-high' },
    PENDING:  { label: 'PENDING ACTION', cls: 'badge-neutral' },
  }
  const item = map[norm] || map.PENDING
  return <span className={`badge ${item.cls}`}>{item.label}</span>
}

const SortIcon = ({ col, sortKey, sortDir }) => {
  if (sortKey !== col) return <ChevronsUpDown size={12} className="sort-icon" />
  if (sortDir === 'asc') return <ChevronUp size={12} className="sort-icon active" />
  return <ChevronDown size={12} className="sort-icon active" />
}

const CustomerTable = ({ customers = [], loading = false, showFilters = true }) => {
  const navigate = useNavigate()

  const [search, setSearch]             = useState('')
  const [riskFilter, setRisk]           = useState('ALL')
  const [serviceFilter, setService]     = useState('ALL')
  const [contractFilter, setContract]   = useState('ALL')
  const [sortKey, setSortKey]           = useState('customerId')
  const [sortDir, setSortDir]           = useState('asc')
  const [page, setPage]                 = useState(1)
  const [pageSize, setPageSize]         = useState(10)

  const handleSort = (col) => {
    if (sortKey === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(col)
      setSortDir('asc')
    }
    setPage(1)
  }

  const handleClearFilters = () => {
    setSearch('')
    setRisk('ALL')
    setService('ALL')
    setContract('ALL')
    setPage(1)
  }

  const hasActiveFilters = search || riskFilter !== 'ALL' || serviceFilter !== 'ALL' || contractFilter !== 'ALL'

  // Filtered & sorted data
  const processed = useMemo(() => {
    let data = [...customers]

    if (search.trim()) {
      const q = search.toLowerCase()
      data = data.filter((c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.customerId || '').toLowerCase().includes(q) ||
        (c.customer_id || '').toLowerCase().includes(q)
      )
    }

    if (riskFilter !== 'ALL') {
      data = data.filter((c) => (c.riskLevel || '').toUpperCase() === riskFilter)
    }

    if (serviceFilter !== 'ALL') {
      data = data.filter((c) => {
        const s = (c.internetService || c.internet_service || '').toLowerCase()
        return s.includes(serviceFilter.toLowerCase())
      })
    }

    if (contractFilter !== 'ALL') {
      data = data.filter((c) => {
        const k = (c.contract || '').toLowerCase()
        return k.includes(contractFilter.toLowerCase())
      })
    }

    data.sort((a, b) => {
      let valA = a[sortKey] ?? ''
      let valB = b[sortKey] ?? ''
      if (typeof valA === 'string') valA = valA.toLowerCase()
      if (typeof valB === 'string') valB = valB.toLowerCase()
      if (valA < valB) return sortDir === 'asc' ? -1 : 1
      if (valA > valB) return sortDir === 'asc' ? 1 : -1
      return 0
    })

    return data
  }, [customers, search, riskFilter, serviceFilter, contractFilter, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(processed.length / pageSize))
  const paginated  = processed.slice((page - 1) * pageSize, page * pageSize)

  return (
    <div className="customer-table-wrapper">
      {/* ── Toolbar: Search & Multi-Filters ────────────────────── */}
      {showFilters && (
        <div className="table-toolbar">
          <div className="toolbar-search">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Filter by customer ID or name…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="toolbar-search-input"
            />
            {search && (
              <button className="search-clear-btn" onClick={() => setSearch('')}>
                <X size={13} />
              </button>
            )}
          </div>

          <div className="toolbar-filters">
            {/* Risk Tier Filter */}
            <select
              className="filter-select"
              value={riskFilter}
              onChange={(e) => {
                setRisk(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by risk tier"
            >
              <option value="ALL">All Risk Levels</option>
              <option value="HIGH">High Risk (≥70%)</option>
              <option value="MEDIUM">Medium Risk (40-69%)</option>
              <option value="LOW">Low Risk (&lt;40%)</option>
            </select>

            {/* Connection / Operator Filter */}
            <select
              className="filter-select"
              value={serviceFilter}
              onChange={(e) => {
                setService(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by connection"
            >
              <option value="ALL">All Connections</option>
              <option value="fiber">Fiber Optic</option>
              <option value="dsl">DSL Broadband</option>
              <option value="no">No Internet</option>
            </select>

            {/* Contract Type Filter */}
            <select
              className="filter-select"
              value={contractFilter}
              onChange={(e) => {
                setContract(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by contract"
            >
              <option value="ALL">All Contracts</option>
              <option value="month">Month-to-month</option>
              <option value="one">One Year</option>
              <option value="two">Two Year</option>
            </select>

            {hasActiveFilters && (
              <button className="btn btn-sm btn-ghost clear-btn" onClick={handleClearFilters}>
                <X size={12} /> Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Table Container ────────────────────────────────────── */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th onClick={() => handleSort('customerId')} className="sortable-th">
                <div className="th-content">
                  <span>Customer</span>
                  <SortIcon col="customerId" sortKey={sortKey} sortDir={sortDir} />
                </div>
              </th>

              <th onClick={() => handleSort('internetService')} className="sortable-th">
                <div className="th-content">
                  <span>Connection</span>
                  <SortIcon col="internetService" sortKey={sortKey} sortDir={sortDir} />
                </div>
              </th>

              <th onClick={() => handleSort('tenure')} className="sortable-th">
                <div className="th-content">
                  <span>Tenure</span>
                  <SortIcon col="tenure" sortKey={sortKey} sortDir={sortDir} />
                </div>
              </th>

              <th onClick={() => handleSort('monthlyCharges')} className="sortable-th">
                <div className="th-content">
                  <span>Monthly Bill</span>
                  <SortIcon col="monthlyCharges" sortKey={sortKey} sortDir={sortDir} />
                </div>
              </th>

              <th onClick={() => handleSort('contract')} className="sortable-th">
                <div className="th-content">
                  <span>Contract</span>
                  <SortIcon col="contract" sortKey={sortKey} sortDir={sortDir} />
                </div>
              </th>

              <th onClick={() => handleSort('churnProbability')} className="sortable-th">
                <div className="th-content">
                  <span>Churn Prob.</span>
                  <SortIcon col="churnProbability" sortKey={sortKey} sortDir={sortDir} />
                </div>
              </th>

              <th>Risk Level</th>
              <th>Recommended Service</th>
              <th>Retention Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              [...Array(pageSize)].map((_, i) => (
                <tr key={i}>
                  <td colSpan={10} style={{ padding: '14px 16px' }}>
                    <div className="skeleton skeleton-text" style={{ margin: 0 }} />
                  </td>
                </tr>
              ))
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={10}>
                  <div className="empty-state">
                    <Users size={32} color="var(--text-muted)" />
                    <h3>No Matching Customers Found</h3>
                    <p>Try broadening your search query or reset active filters.</p>
                    {hasActiveFilters && (
                      <button className="btn btn-sm btn-secondary" onClick={handleClearFilters}>
                        Reset Filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              paginated.map((c, idx) => {
                const prob = c.churnProbability
                const probPct = prob != null ? `${(prob * 100).toFixed(1)}%` : '—'
                const rec = c.retentionRecommendation || {}
                const recService = rec.recommendedService || (c.riskLevel === 'HIGH' ? 'Fiber Care & Contract Lock' : 'Loyalty Account Optimization')
                const retStatus = rec.retentionStatus || 'PENDING'
                const targetId = c.id || c.customerId || c.customer_id

                return (
                  <tr key={c.id || c.customerId || idx}>
                    {/* Customer */}
                    <td>
                      <div className="cust-cell">
                        <span className="cust-id">{c.customerId || c.customer_id || 'CUST-001'}</span>
                        {c.name && <span className="cust-name">{c.name}</span>}
                      </div>
                    </td>

                    {/* Connection */}
                    <td>
                      <div className="service-tag">
                        <Wifi size={13} color="var(--primary-accent)" />
                        <span>{c.internetService || c.internet_service || 'Broadband'}</span>
                      </div>
                    </td>

                    {/* Tenure */}
                    <td>
                      <span>{c.tenure ?? 0} mo</span>
                    </td>

                    {/* Monthly Bill */}
                    <td>
                      <span className="currency-val">
                        ${Number(c.monthlyCharges ?? c.monthly_charges ?? 0).toFixed(2)}
                      </span>
                    </td>

                    {/* Contract */}
                    <td>
                      <span className="contract-val">{c.contract || 'Month-to-month'}</span>
                    </td>

                    {/* Churn Probability */}
                    <td>
                      <span
                        className="prob-val"
                        style={{
                          color: (c.riskLevel || '').toUpperCase() === 'HIGH' ? 'var(--risk-high)'
                               : (c.riskLevel || '').toUpperCase() === 'MEDIUM' ? 'var(--risk-medium)'
                               : 'var(--risk-low)',
                          fontWeight: 700,
                        }}
                      >
                        {probPct}
                      </span>
                    </td>

                    {/* Risk Tier */}
                    <td>
                      <RiskBadge level={c.riskLevel} />
                    </td>

                    {/* Recommended Service */}
                    <td style={{ maxWidth: 220 }}>
                      <div className="rec-service-cell" title={recService}>
                        <Sparkles size={12} color="var(--ai-accent)" />
                        <span>{recService}</span>
                      </div>
                    </td>

                    {/* Retention Status */}
                    <td>
                      <RetentionStatusBadge status={retStatus} />
                    </td>

                    {/* Action */}
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => navigate(`/customers/${targetId}`)}
                        title="View customer profile and churn retention strategy"
                      >
                        <Eye size={13} />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Table Footer & Pagination ──────────────────────────── */}
      <div className="table-footer">
        <div className="table-count">
          Showing <strong>{Math.min(processed.length, (page - 1) * pageSize + 1)}</strong> to{' '}
          <strong>{Math.min(processed.length, page * pageSize)}</strong> of{' '}
          <strong>{processed.length.toLocaleString()}</strong> customers
        </div>

        <div className="table-pagination">
          <div className="page-size-selector">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value))
                setPage(1)
              }}
              aria-label="Rows per page"
            >
              {PAGE_SIZES.map((sz) => (
                <option key={sz} value={sz}>{sz}</option>
              ))}
            </select>
          </div>

          <div className="pagination-buttons">
            <button
              className="btn btn-sm btn-ghost"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="page-number">
              Page {page} of {totalPages}
            </span>
            <button
              className="btn btn-sm btn-ghost"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CustomerTable
