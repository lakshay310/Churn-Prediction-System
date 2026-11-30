/**
 * Sidebar.jsx
 * -----------
 * ChurnGuard AI Enterprise Navigation Sidebar.
 * Grouped navigation sections with active route detection, tooltips,
 * collapse/expand animations, and mobile drawer accessibility.
 */

import React from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  UploadCloud,
  Sparkles,
  TrendingDown,
  BrainCircuit,
  FileBarChart,
  Activity,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import './Sidebar.css'

const NAV_SECTIONS = [
  {
    title: 'OVERVIEW',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    ],
  },
  {
    title: 'CUSTOMERS',
    items: [
      { to: '/customers', icon: Users, label: 'All Customers' },
      { to: '/upload',    icon: UploadCloud, label: 'Upload Data' },
    ],
  },
  {
    title: 'INTELLIGENCE',
    items: [
      { to: '/predictions?mode=new',  icon: Sparkles,      label: 'New Prediction' },
      { to: '/predictions',           icon: TrendingDown,  label: 'Prediction Results' },
      { to: '/reports?tab=insights',  icon: BrainCircuit,  label: 'AI Insights' },
    ],
  },
  {
    title: 'REPORTING',
    items: [
      { to: '/reports', icon: FileBarChart, label: 'Reports & Analytics' },
    ],
  },
]

const Sidebar = ({ collapsed, onToggle, className = '', onClose }) => {
  const { logout } = useAuth()
  const navigate   = useNavigate()
  const location   = useLocation()

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
      toast.success('Logged out successfully')
    } catch {
      toast.error('Failed to logout')
    }
  }

  const isItemActive = (to) => {
    const [path, query] = to.split('?')
    if (query) {
      return location.pathname === path && location.search.includes(query)
    }
    return location.pathname === path && !location.search
  }

  return (
    <aside
      className={`sidebar ${collapsed ? 'collapsed' : ''} ${className}`}
      aria-label="Main Navigation"
    >
      {/* Brand Header */}
      <div className="sidebar-brand">
        <div className="brand-icon-wrapper" onClick={() => navigate('/dashboard')}>
          <div className="brand-icon">
            <ShieldCheck size={22} />
          </div>
        </div>

        {!collapsed && (
          <div className="brand-text" onClick={() => navigate('/dashboard')}>
            <div className="brand-name-row">
              <span className="brand-name">ChurnGuard</span>
              <span className="brand-ai-badge">AI</span>
            </div>
            <span className="brand-sub">Enterprise Retention</span>
          </div>
        )}

        <button
          className="sidebar-toggle"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand (Ctrl+B)' : 'Collapse'}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="sidebar-nav">
        {NAV_SECTIONS.map((section, sIdx) => (
          <div key={sIdx} className="nav-section">
            {!collapsed && (
              <span className="nav-section-title">{section.title}</span>
            )}
            <ul className="nav-list">
              {section.items.map(({ to, icon: Icon, label }) => {
                const active = isItemActive(to)
                return (
                  <li key={to}>
                    <NavLink
                      to={to}
                      className={`nav-item ${active ? 'active' : ''}`}
                      onClick={() => {
                        if (onClose) onClose()
                      }}
                      title={collapsed ? label : undefined}
                    >
                      <Icon size={18} className="nav-icon" />
                      {!collapsed && <span className="nav-label">{label}</span>}
                      {collapsed && <span className="nav-tooltip">{label}</span>}
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer with Logout */}
      <div className="sidebar-footer">
        <button
          className="nav-item nav-logout"
          onClick={handleLogout}
          title={collapsed ? 'Logout' : undefined}
          aria-label="Sign out"
        >
          <LogOut size={18} className="nav-icon" />
          {!collapsed && <span className="nav-label">Sign Out</span>}
          {collapsed && <span className="nav-tooltip">Sign Out</span>}
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
