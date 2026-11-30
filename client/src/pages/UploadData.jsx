/**
 * UploadData.jsx
 * --------------
 * ChurnGuard AI Bulk Ingestion Workspace.
 *
 * Implements Phase 9 Specifications:
 * - Hosts the advanced UploadCSV pre-validation engine.
 * - Outlines expected Telco feature schema and pipeline architecture.
 * - Provides immediate navigation into Directory or Batch Predictions once processed.
 */

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText, CheckCircle, ArrowRight, Info,
  Users, Brain, Zap, ShieldCheck
} from 'lucide-react'
import UploadCSV from '../components/UploadCSV'
import './UploadData.css'

const EXPECTED_COLUMNS = [
  'customerID',
  'gender',
  'SeniorCitizen',
  'Partner',
  'Dependents',
  'tenure',
  'PhoneService',
  'MultipleLines',
  'InternetService',
  'OnlineSecurity',
  'OnlineBackup',
  'DeviceProtection',
  'TechSupport',
  'StreamingTV',
  'StreamingMovies',
  'Contract',
  'PaperlessBilling',
  'PaymentMethod',
  'MonthlyCharges',
  'TotalCharges',
]

const UploadData = () => {
  const navigate  = useNavigate()
  const [result, setResult] = useState(null)

  const handleSuccess = (data) => {
    setResult(data)
  }

  return (
    <div className="page-inner">
      {/* ── Header ────────────────────────────────────────────── */}
      <div className="page-header">
        <h1>Customer Dataset Ingestion</h1>
        <p>Import customer cohorts via CSV to run calibrated ML churn scoring and retention synthesis</p>
      </div>

      <div className="upload-page-layout">
        {/* Main upload area */}
        <div className="upload-main">
          <div className="card">
            <div className="card-header-row">
              <div className="card-title-group">
                <FileText size={20} className="card-title-icon" color="var(--primary-accent)" />
                <div>
                  <h2 className="section-title" style={{ marginBottom: 2 }}>Import Customer CSV</h2>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    Drop a batch file to automatically map features, score attrition, and generate AI retention playbooks
                  </p>
                </div>
              </div>
            </div>

            <div className="divider" />
            <UploadCSV onUploadSuccess={handleSuccess} />

            {/* Post-upload actions */}
            {result && (
              <div className="post-upload-actions">
                <div className="post-upload-stat">
                  <CheckCircle size={16} style={{ color: 'var(--success)' }} />
                  <span>
                    <strong>{result.inserted ?? result.total ?? 'All'}</strong> records successfully processed into database.
                    {result.skipped > 0 && <>, <strong>{result.skipped}</strong> existing records updated</>}
                  </span>
                </div>
                <div className="post-upload-btns">
                  <button
                    className="btn btn-secondary"
                    onClick={() => navigate('/customers')}
                  >
                    <Users size={15} /> Open Directory
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate('/predictions')}
                  >
                    <span>View Predictions</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar info */}
        <div className="upload-sidebar">
          {/* Expected format */}
          <div className="card upload-info-card">
            <h3 className="section-title">
              <Info size={16} style={{ display: 'inline', marginRight: 6 }} color="var(--primary-accent)" />
              Expected Column Schema
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
              Standard 20-feature Telco schema with header row required:
            </p>
            <div className="column-list">
              {EXPECTED_COLUMNS.map((col) => (
                <div key={col} className="column-tag">
                  <span className="column-dot" />
                  {col}
                </div>
              ))}
            </div>
          </div>

          {/* How it works */}
          <div className="card upload-info-card">
            <h3 className="section-title">Pipeline Architecture</h3>
            <div className="how-steps">
              {[
                { icon: FileText, label: 'Ingest & Validate', desc: 'Pre-checks headers, types, and duplicate IDs' },
                { icon: Brain,    label: 'Feature Engineering', desc: 'Computes billing ratios and addon counts' },
                { icon: Zap,      label: 'ML Prediction',       desc: 'Calculates calibrated churn probability' },
                { icon: ShieldCheck, label: 'Retention Synthesis', desc: 'Prescriptive ML model simulates optimal retention package' },
              ].map(({ icon: Icon, label, desc }, i) => (
                <div key={i} className="how-step">
                  <div className="how-step-num">{i + 1}</div>
                  <div className="how-step-icon">
                    <Icon size={16} />
                  </div>
                  <div>
                    <p className="how-step-label">{label}</p>
                    <p className="how-step-desc">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UploadData
