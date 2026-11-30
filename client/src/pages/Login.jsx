/**
 * Login page — Email/password auth with register tab.
 * Uses AuthContext.login() / AuthContext.registerUser() → real backend.
 * Keeps demo fallback ONLY for network errors (backend not started yet).
 */

import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Mail, Lock, Eye, EyeOff, Brain, AlertCircle, User, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import './Login.css'

const Login = () => {
  const { login, registerUser, isAuthenticated } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()

  const from = location.state?.from?.pathname || '/dashboard'

  // ── Tab state ─────────────────────────────────────────────
  const [tab, setTab] = useState('login')   // 'login' | 'register'

  // ── Form state ────────────────────────────────────────────
  const [form, setForm]         = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [errors, setErrors]     = useState({})
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [apiError, setApiError] = useState('')

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) navigate(from, { replace: true })
  }, [isAuthenticated, navigate, from])

  const switchTab = (t) => {
    setTab(t)
    setErrors({})
    setApiError('')
    setForm({ name: '', email: '', password: '', confirmPassword: '' })
  }

  // ── Validation ──────────────────────────────────────────
  const validate = () => {
    const errs = {}
    if (tab === 'register') {
      if (!form.name.trim()) errs.name = 'Name is required.'
      else if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.'
    }
    if (!form.email.trim()) errs.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Enter a valid email.'
    if (!form.password) errs.password = 'Password is required.'
    else if (form.password.length < 6) errs.password = 'Password must be at least 6 characters.'
    if (tab === 'register') {
      if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match.'
    }
    return errs
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    setErrors((e) => ({ ...e, [name]: '' }))
    setApiError('')
  }

  // ── Submit ────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    setLoading(true)
    setApiError('')

    try {
      if (tab === 'login') {
        await login({ email: form.email.trim(), password: form.password })
        toast.success('Welcome back! 👋')
        navigate(from, { replace: true })
      } else {
        await registerUser({ name: form.name.trim(), email: form.email.trim(), password: form.password })
        toast.success('Account created! Welcome aboard 🚀')
        navigate(from, { replace: true })
      }
    } catch (err) {
      // Demo fallback if backend is not running yet
      if (
        err.message?.includes('Network error') ||
        err.message?.includes('backend running')
      ) {
        // Simulate demo login so the UI is still explorable
        const demoUser = { id: 1, name: form.name || 'Demo User', email: form.email, role: 'analyst' }
        localStorage.setItem('churn_auth_token', 'demo-jwt-token')
        localStorage.setItem('churn_user', JSON.stringify(demoUser))
        toast.success('Running in demo mode — backend not connected', { icon: '⚠️' })
        window.location.replace('/dashboard')
        return
      }
      setApiError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Demo quick-fill and auto-submit
  const fillDemo = async () => {
    setTab('login')
    setErrors({})
    setApiError('')
    const demoEmail    = 'admin@churnai.com'
    const demoPassword = 'password123'
    setForm({ name: '', email: demoEmail, password: demoPassword, confirmPassword: '' })

    // Auto-submit after a short delay so React re-renders the form values first
    setLoading(true)
    try {
      await login({ email: demoEmail, password: demoPassword })
      toast.success('Welcome to the demo! 🚀')
      navigate(from, { replace: true })
    } catch (err) {
      if (
        err.message?.includes('Network error') ||
        err.message?.includes('backend running')
      ) {
        const demoUser = { id: 1, name: 'Admin User', email: demoEmail, role: 'admin' }
        localStorage.setItem('churn_auth_token', 'demo-jwt-token')
        localStorage.setItem('churn_user', JSON.stringify(demoUser))
        toast.success('Running in demo mode — backend not connected', { icon: '⚠️' })
        window.location.replace('/dashboard')
        return
      }
      setApiError(err.message || 'Demo login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* Background decoration */}
      <div className="login-bg">
        <div className="login-bg-blob blob-1" />
        <div className="login-bg-blob blob-2" />
        <div className="login-bg-grid" />
      </div>

      <div className="login-container">
        {/* Logo / Brand */}
        <div className="login-brand">
          <div className="login-brand-icon">
            <Brain size={28} />
          </div>
          <div>
            <h1 className="login-brand-name">ChurnAI</h1>
            <p className="login-brand-tagline">Customer Intelligence Platform</p>
          </div>
        </div>

        {/* Card */}
        <div className="login-card card-glass">
          {/* Tabs */}
          <div className="login-tabs">
            <button
              className={`login-tab ${tab === 'login' ? 'active' : ''}`}
              onClick={() => switchTab('login')}
              type="button"
            >
              Sign In
            </button>
            <button
              className={`login-tab ${tab === 'register' ? 'active' : ''}`}
              onClick={() => switchTab('register')}
              type="button"
            >
              Register
            </button>
          </div>

          <div className="login-card-header">
            <h2>{tab === 'login' ? 'Welcome back' : 'Create account'}</h2>
            <p>{tab === 'login' ? 'Sign in to continue to your dashboard' : 'Set up your ChurnAI account'}</p>
          </div>

          {/* Demo credentials card */}
          <div className="demo-banner">
            <Zap size={14} />
            <div className="demo-banner-content">
              <span className="demo-banner-label">Try the demo account</span>
              <span className="demo-banner-creds">
                <strong>admin@churnai.com</strong> &nbsp;/&nbsp; <strong>password123</strong>
              </span>
            </div>
            <button className="demo-fill-btn" onClick={fillDemo} type="button" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in as Demo'}
            </button>
          </div>

          {/* API error */}
          {apiError && (
            <div className="login-error" role="alert">
              <AlertCircle size={16} />
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="login-form">

            {/* Name — Register only */}
            {tab === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="login-name">Full name</label>
                <div className="form-input-wrapper">
                  <User size={16} className="form-input-icon" />
                  <input
                    id="login-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    className={`form-input ${errors.name ? 'error' : ''}`}
                    placeholder="Rahul Sharma"
                    value={form.name}
                    onChange={handleChange}
                    disabled={loading}
                  />
                </div>
                {errors.name && (
                  <span className="form-error"><AlertCircle size={12} />{errors.name}</span>
                )}
              </div>
            )}

            {/* Email */}
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email address</label>
              <div className="form-input-wrapper">
                <Mail size={16} className="form-input-icon" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="admin@company.com"
                  value={form.email}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>
              {errors.email && (
                <span className="form-error"><AlertCircle size={12} />{errors.email}</span>
              )}
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <div className="form-input-wrapper">
                <Lock size={16} className="form-input-icon" />
                <input
                  id="login-password"
                  name="password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  className={`form-input ${errors.password ? 'error' : ''}`}
                  placeholder={tab === 'register' ? 'Min. 6 characters' : 'Enter your password'}
                  value={form.password}
                  onChange={handleChange}
                  disabled={loading}
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  className="form-input-action"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <span className="form-error"><AlertCircle size={12} />{errors.password}</span>
              )}
            </div>

            {/* Confirm password — Register only */}
            {tab === 'register' && (
              <div className="form-group">
                <label className="form-label" htmlFor="login-confirm">Confirm password</label>
                <div className="form-input-wrapper">
                  <Lock size={16} className="form-input-icon" />
                  <input
                    id="login-confirm"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                    placeholder="Repeat your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    disabled={loading}
                  />
                </div>
                {errors.confirmPassword && (
                  <span className="form-error"><AlertCircle size={12} />{errors.confirmPassword}</span>
                )}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-primary btn-lg login-submit"
              disabled={loading}
            >
              {loading ? (
                <><span className="spinner" /> {tab === 'login' ? 'Signing in…' : 'Creating account…'}</>
              ) : (
                tab === 'login' ? 'Sign in' : 'Create account'
              )}
            </button>
          </form>

          {/* Switch tab link */}
          <p className="login-switch">
            {tab === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              className="login-switch-btn"
              onClick={() => switchTab(tab === 'login' ? 'register' : 'login')}
            >
              {tab === 'login' ? 'Register' : 'Sign in'}
            </button>
          </p>
        </div>

        <p className="login-footer">
          ChurnAI — AI-powered customer retention analytics
        </p>
      </div>
    </div>
  )
}

export default Login
