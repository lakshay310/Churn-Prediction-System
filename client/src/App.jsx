/**
 * App.jsx — Root application with routing, layout shell, and protected routes.
 *
 * Route structure:
 *   /login              — Public (redirects to /dashboard if authenticated)
 *   /                   — Redirects to /dashboard
 *   /dashboard          — Protected
 *   /customers          — Protected
 *   /customers/:id      — Protected
 *   /upload             — Protected
 *   /predictions        — Protected
 *   /predict            — Redirects to /predictions?mode=new
 *   /reports            — Protected
 *
 * Layout shell wraps all protected routes with Sidebar + Navbar.
 */

import React, { useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom'

import { AuthProvider, useAuth } from './context/AuthContext'

import Navbar  from './components/Navbar'
import Sidebar from './components/Sidebar'

import Login              from './pages/Login'
import Dashboard          from './pages/Dashboard'
import Customers          from './pages/Customers'
import CustomerDetail     from './pages/CustomerDetail'
import UploadData         from './pages/UploadData'
import PredictionResults  from './pages/PredictionResults'
import Reports            from './pages/Reports'

// ── Protected route guard ────────────────────────────────────
const ProtectedRoute = () => {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
        flexDirection: 'column',
        gap: 16,
      }}>
        <div className="spinner spinner-lg" style={{ color: 'var(--brand)' }} />
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading ChurnGuard AI…</p>
      </div>
    )
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />
}

// ── App shell layout (Sidebar + Navbar + page content) ───────
const AppShell = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  const toggleSidebar = () => {
    if (window.innerWidth <= 768) {
      setMobileSidebarOpen((p) => !p)
    } else {
      setSidebarCollapsed((p) => !p)
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
        className={mobileSidebarOpen ? 'mobile-open' : ''}
        onClose={() => setMobileSidebarOpen(false)}
      />

      {/* Mobile overlay backdrop */}
      {mobileSidebarOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            zIndex: 190,
          }}
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <div className={`main-content ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Navbar
          onToggleSidebar={toggleSidebar}
          sidebarCollapsed={sidebarCollapsed}
          className={sidebarCollapsed ? 'collapsed' : ''}
        />
        <div className="page-wrapper">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

// ── Root App ─────────────────────────────────────────────────
const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />

          {/* Protected shell */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"          element={<Dashboard />} />
              <Route path="/customers"          element={<Customers />} />
              <Route path="/customers/:id"      element={<CustomerDetail />} />
              <Route path="/upload"             element={<UploadData />} />
              <Route path="/predictions"        element={<PredictionResults />} />
              <Route path="/predict"            element={<Navigate to="/predictions?mode=new" replace />} />
              <Route path="/reports"            element={<Reports />} />
            </Route>
          </Route>

          {/* Fallback — 404 */}
          <Route
            path="*"
            element={
              <div style={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 16,
                background: 'var(--bg-primary)',
              }}>
                <h1 style={{ fontSize: 64, fontWeight: 800, color: 'var(--text-muted)' }}>404</h1>
                <p style={{ color: 'var(--text-secondary)' }}>Page not found.</p>
                <a href="/dashboard" className="btn btn-primary">Go to Dashboard</a>
              </div>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
