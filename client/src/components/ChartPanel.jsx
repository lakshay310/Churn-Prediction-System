/**
 * ChartPanel — Reusable wrapper card for any Recharts chart.
 * Handles the card layout, title, subtitle, loading, and empty states.
 */

import React from 'react'
import { ResponsiveContainer } from 'recharts'
import { BarChart2 } from 'lucide-react'
import './ChartPanel.css'

const ChartPanel = ({
  title,
  subtitle,
  children,
  loading = false,
  height = 240,
  action,
  className = '',
}) => {
  return (
    <div className={`chart-panel card ${className}`}>
      {/* Header */}
      <div className="chart-panel-header">
        <div>
          <h3 className="chart-panel-title">{title}</h3>
          {subtitle && <p className="chart-panel-subtitle">{subtitle}</p>}
        </div>
        {action && <div className="chart-panel-action">{action}</div>}
      </div>

      {/* Body */}
      <div className="chart-panel-body" style={{ height }}>
        {loading ? (
          <div className="chart-loading">
            <div className="skeleton" style={{ width: '100%', height: '100%', borderRadius: 8 }} />
          </div>
        ) : React.Children.count(children) === 0 ? (
          <div className="chart-empty">
            <BarChart2 size={40} />
            <span>No data available</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

export default ChartPanel
