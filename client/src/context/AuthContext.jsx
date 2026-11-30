/**
 * AuthContext — Authentication state management
 *
 * Provides: user, isAuthenticated, isLoading, login(), register(), logout()
 * Wraps the entire app; protected routes read from this context.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { login as apiLogin, register as apiRegister, logout as apiLogout } from '../services/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true) // true on first mount while checking storage

  // ── Restore session from localStorage on mount ───────────
  useEffect(() => {
    const storedToken = localStorage.getItem('churn_auth_token')
    const storedUser  = localStorage.getItem('churn_user')

    if (storedToken && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser)
        setUser(parsedUser)
        setIsAuthenticated(true)
      } catch {
        // Corrupt data — clear it
        localStorage.removeItem('churn_auth_token')
        localStorage.removeItem('churn_user')
      }
    }
    setIsLoading(false)
  }, [])

  // ── Login ────────────────────────────────────────────────
  const login = useCallback(async (credentials) => {
    const data = await apiLogin(credentials)
    // data shape from backend: { token: string, user: { id, name, email, role } }
    const { token, user: userData } = data
    localStorage.setItem('churn_auth_token', token)
    localStorage.setItem('churn_user', JSON.stringify(userData))
    setUser(userData)
    setIsAuthenticated(true)
    return userData
  }, [])

  // ── Register ─────────────────────────────────────────────
  const registerUser = useCallback(async (formData) => {
    const data = await apiRegister(formData)
    const { token, user: userData } = data
    localStorage.setItem('churn_auth_token', token)
    localStorage.setItem('churn_user', JSON.stringify(userData))
    setUser(userData)
    setIsAuthenticated(true)
    return userData
  }, [])

  // ── Logout ───────────────────────────────────────────────
  // JWT is stateless — just clear local storage. No server call needed.
  const logout = useCallback(async () => {
    await apiLogout()
    localStorage.removeItem('churn_auth_token')
    localStorage.removeItem('churn_user')
    setUser(null)
    setIsAuthenticated(false)
  }, [])

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    registerUser,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
