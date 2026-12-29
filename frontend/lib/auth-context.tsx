'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth as useClerkAuth, useClerk, useUser } from '@clerk/nextjs'
import type { User } from '@/frontend/types'
import { authService } from '@/frontend/services/auth.service'
import { getApiErrorMessage, sessionStorage, setAccessTokenProvider } from '@/frontend/services/api-client'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  notice: string | null
  updateUser: (user: User) => void
  retryProfileSync: () => void
  logout: () => Promise<void>
  clearError: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth()
  const { signOut } = useClerk()
  const { user: clerkUser } = useUser()
  const clerkUserId = clerkUser?.id
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [syncAttempt, setSyncAttempt] = useState(0)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    setAccessTokenProvider(() => getToken())
    let ignore = false

    async function syncProfile() {
      if (!isLoaded) return
      if (!isSignedIn || !clerkUserId) {
        sessionStorage.clear()
        if (!ignore && mountedRef.current) {
          setUser(null)
          setError(null)
          setIsLoading(false)
        }
        return
      }

      setIsLoading(true)
      try {
        const profile = await authService.sync()
        if (!ignore && mountedRef.current) {
          sessionStorage.saveUser(profile.user)
          setUser(profile.user)
          setError(null)
        }
      } catch (err: unknown) {
        if (!ignore && mountedRef.current) {
          setUser(null)
          setError(getApiErrorMessage(err, 'Unable to load your CloudPay profile.'))
        }
      } finally {
        if (!ignore && mountedRef.current) setIsLoading(false)
      }
    }

    void syncProfile()
    return () => { ignore = true }
  }, [isLoaded, isSignedIn, clerkUserId, getToken, syncAttempt])

  const updateUser = useCallback((nextUser: User) => {
    setUser(nextUser)
    sessionStorage.saveUser(nextUser)
  }, [])

  const retryProfileSync = useCallback(() => {
    setError(null)
    setIsLoading(true)
    setSyncAttempt(attempt => attempt + 1)
  }, [])

  const logout = useCallback(async () => {
    sessionStorage.clear()
    if (mountedRef.current) {
      setUser(null)
      setError(null)
    }
    await signOut({ redirectUrl: '/login' })
  }, [signOut])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    // Clerk owns authentication; profile sync is a separate step. Keeping these
    // states separate prevents a temporary API failure from sending signed-in
    // users back to Clerk and immediately redirecting them to the app again.
    isAuthenticated: Boolean(isLoaded && isSignedIn),
    isLoading,
    error,
    notice: null,
    updateUser,
    retryProfileSync,
    logout,
    clearError: () => setError(null),
  }), [user, isLoaded, isSignedIn, isLoading, error, updateUser, retryProfileSync, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
