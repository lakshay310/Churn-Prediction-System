/**
 * Navbar.jsx
 * ----------
 * ChurnGuard AI Top Navigation Bar.
 * Features:
 * - Dynamic route breadcrumb hierarchy
 * - Global customer search bar (navigates to /customers with search query)
 * - Real-time ML & System status badge
 * - Notifications tray
 * - User Profile Dropdown & Quick Actions
 */

import React, { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import {
  Bell,
  Search,
  LogOut,
  ChevronDown,
  Menu,
  User,
  ChevronRight,
  Sparkles,
  Database,
  ExternalLink,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import './Navbar.css'

const BREADCRUMB_MAP = {
  '/dashboard':   ['Overview', 'Dashboard'],
  '/customers':   ['Customers', 'All Customers'],
  '/upload':      ['Customers', 'Upload Data'],
  '/predictions': ['Intelligence', 'Predictions'],
  '/reports':     ['Reporting', 'Analytics & Reports'],
}

const Navbar = ({ onToggleSidebar, sidebarCollapsed }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen]       = useState(false)
  const [searchQuery, setSearchQuery]   = useState('')

  // Determine breadcrumbs
  let crumbs = BREADCRUMB_MAP[location.pathname]
  if (!crumbs) {
    if (location.pathname.startsWith('/customers/')) {
      crumbs = ['Customers', 'Customer Profile']
    } else {
      crumbs = ['ChurnGuard AI', 'Workspace']
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/customers?search=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
      toast.success('Signed out successfully')
    } catch {
      toast.error('Logout failed')
    }
  }

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : 'CG'

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          className="navbar-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          title="Toggle sidebar navigation"
        >
          <Menu size={18} />
        </button>

        {/* Dynamic Breadcrumbs */}
        <nav className="navbar-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/dashboard" className="crumb-root">
            ChurnGuard
          </Link>
          <ChevronRight size={13} className="crumb-separator" />
          <span className="crumb-section">{crumbs[0]}</span>
          <ChevronRight size={13} className="crumb-separator" />
          <span className="crumb-current">{crumbs[1]}</span>
        </nav>
      </div>

      <div className="navbar-right">
        {/* Global Search Input */}
        <form className="navbar-search-form" onSubmit={handleSearchSubmit}>
          <Search size={14} className="search-icon" />
          <input
            type="text"
            className="navbar-search-input"
            placeholder="Search by ID or name… (Press Enter)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>

        {/* Notifications Tray */}
        <div className="navbar-icon-btn-wrapper">
          <button
            className="btn-icon navbar-icon-btn"
            onClick={() => setNotifOpen((p) => !p)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
          >
            <Bell size={17} />
            <span className="notif-badge">2</span>
          </button>

          {notifOpen && (
            <div className="navbar-dropdown notif-dropdown">
              <div className="dropdown-header">
                <span>System Alerts</span>
                <span className="dropdown-counter">2 unread</span>
              </div>
              <div className="notif-list">
                <div className="notif-item notif-success">
                  <p>Machine learning pipeline loaded with calibrated probabilities</p>
                  <span>Active pipeline</span>
                </div>
                <div className="notif-item notif-warning">
                  <p>High-risk customer segment requires immediate retention action</p>
                  <span>Real-time monitoring</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Account Menu */}
        <div className="navbar-icon-btn-wrapper">
          <button
            className="navbar-user-btn"
            onClick={() => setUserMenuOpen((p) => !p)}
            aria-expanded={userMenuOpen}
          >
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'Lead Analyst'}</span>
              <span className="user-role">{user?.role || 'Retention Operations'}</span>
            </div>
            <ChevronDown size={13} className={userMenuOpen ? 'chevron-up' : ''} />
          </button>

          {userMenuOpen && (
            <div className="navbar-dropdown user-dropdown">
              <div className="dropdown-header">
                <strong>{user?.name || 'Lead Analyst'}</strong>
                <span>{user?.email || 'analyst@churnguard.ai'}</span>
              </div>
              <button
                className="dropdown-item"
                onClick={() => {
                  setUserMenuOpen(false)
                  navigate('/upload')
                }}
              >
                <Database size={14} /> Import Data (CSV)
              </button>
              <div className="dropdown-divider" />
              <button
                className="dropdown-item dropdown-item-danger"
                onClick={handleLogout}
              >
                <LogOut size={14} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Backdrop overlay */}
      {(userMenuOpen || notifOpen) && (
        <div
          className="navbar-overlay"
          onClick={() => {
            setUserMenuOpen(false)
            setNotifOpen(false)
          }}
        />
      )}
    </header>
  )
}

export default Navbar
