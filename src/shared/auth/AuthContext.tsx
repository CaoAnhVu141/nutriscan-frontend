import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { fetchCurrentUser } from '@/features/user/api/userApi'
import type { CurrentUser } from '@/features/user/types/user'
import { registerSessionExpiredHandler } from '@/shared/api/httpClient'
import { tokenStorage } from '@/shared/auth/tokenStorage'
import { AuthContext, type AuthContextValue } from '@/shared/auth/authContextValue'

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
    return () => registerSessionExpiredHandler(null)
  }, [logout])

  useEffect(() => {
    queueMicrotask(() => void loadUser())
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

