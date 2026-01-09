import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import * as api from '@/lib/api'
import { storageKeys } from '@/lib/utils'

type AuthContextValue = {
  token: string | null
  userEmail: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem(storageKeys.token)
    const storedEmail = localStorage.getItem(storageKeys.userEmail)
    setToken(storedToken)
    setUserEmail(storedEmail)
    setLoading(false)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password)
    localStorage.setItem(storageKeys.token, res.accessToken)
    localStorage.setItem(storageKeys.userEmail, email)
    setToken(res.accessToken)
    setUserEmail(email)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(storageKeys.token)
    localStorage.removeItem(storageKeys.userEmail)
    setToken(null)
    setUserEmail(null)
  }, [])

  const value = useMemo(
    () => ({ token, userEmail, loading, login, logout }),
    [token, userEmail, loading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
