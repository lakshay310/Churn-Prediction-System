/**
 * ChurnGauge — Visual circular gauge for churn probability
 * Uses SVG arc for the gauge ring.
 */

import React from 'react'
import './ChurnGauge.css'

const getRiskColor = (probability) => {
  if (probability >= 0.7) return '#ef4444'
  if (probability >= 0.4) return '#f59e0b'
  return '#10b981'
}

const getRiskLabel = (probability) => {
  if (probability >= 0.7) return 'HIGH RISK'
  if (probability >= 0.4) return 'MEDIUM RISK'
  return 'LOW RISK'
}

const getRiskClass = (probability) => {
  if (probability >= 0.7) return 'high'
  if (probability >= 0.4) return 'medium'
  return 'low'
}

/**
 * @param {number} probability — 0 to 1
 * @param {number} [size=160]  — diameter in px
 */
const ChurnGauge = ({ probability = 0, size = 160, showLabel = true }) => {
  const safeProb = Math.min(1, Math.max(0, probability ?? 0))
  const pct      = Math.round(safeProb * 100)
  const color    = getRiskColor(safeProb)
  const risk     = getRiskLabel(safeProb)
  const riskCls  = getRiskClass(safeProb)

  // SVG arc math
  const radius    = (size / 2) * 0.75
  const cx        = size / 2
  const cy        = size / 2
  const stroke    = size * 0.075
  const circumference = 2 * Math.PI * radius
  const arcLength  = circumference * 0.75 // 270° gauge
  const dashOffset = arcLength - (arcLength * safeProb)
  const rotation   = 135 // start at bottom-left

  return (
    <div className="churn-gauge" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="gauge-svg">
        {/* Background track */}
        <circle
          cx={cx} cy={cy} r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={stroke}
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          strokeLinecap="round"
          transform={`rotate(${rotation}, ${cx}, ${cy})`}
        />
        {/* Filled arc */}
        <circle
          cx={cx} cy={cy} r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform={`rotate(${rotation}, ${cx}, ${cy})`}
          style={{
            transition: 'stroke-dashoffset 1s ease, stroke 0.4s ease',
            filter: `drop-shadow(0 0 8px ${color}88)`,
          }}
        />
      </svg>

      {/* Center text */}
      <div className="gauge-center">
        <span className="gauge-pct" style={{ color }}>{pct}%</span>
        {showLabel && (
          <span className={`gauge-risk badge-${riskCls}`}>{risk}</span>
        )}
      </div>
    </div>
  )
}

export default ChurnGauge
