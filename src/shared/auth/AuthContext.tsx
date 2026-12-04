import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { fetchCurrentUser } from '@/features/user/api/userApi'
import type { CurrentUser } from '@/features/user/types/user'
import { registerSessionExpiredHandler } from '@/shared/api/httpClient'
import { tokenStorage } from '@/shared/auth/tokenStorage'

interface AuthContextValue {
  user: CurrentUser | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (accessToken: string, refreshToken: string) => Promise<void>
  logout: () => void
  reloadUser: () => Promise<void>
  applyUser: (next: CurrentUser) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadUser = useCallback(async () => {
    if (!tokenStorage.getAccessToken()) {
      setUser(null)
      setIsLoading(false)
      return
    }
    try {
      const response = await fetchCurrentUser()
      setUser(response.data)
    } catch {
      tokenStorage.clear()
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
  }, [])

  const login = useCallback(
    async (accessToken: string, refreshToken: string) => {
      tokenStorage.save(accessToken, refreshToken)
      setIsLoading(true)
      await loadUser()
    },
    [loadUser],
  )

  // Khi refresh token cũng hết hạn, httpClient gọi ngược vào đây
  useEffect(() => {
    registerSessionExpiredHandler(logout)
  }, [logout])

  useEffect(() => {
    void loadUser()
  }, [loadUser])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      login,
      logout,
      reloadUser: loadUser,
      applyUser: setUser,
    }),
    [user, isLoading, login, logout, loadUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth phải nằm trong <AuthProvider>')
  return context
}