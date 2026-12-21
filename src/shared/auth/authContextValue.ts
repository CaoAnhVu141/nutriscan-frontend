import { createContext, useContext } from 'react'
import type { CurrentUser } from '@/features/user/types/user'

export interface AuthContextValue {
  user: CurrentUser | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (accessToken: string, refreshToken: string) => Promise<void>
  logout: () => void
  reloadUser: () => Promise<void>
  applyUser: (next: CurrentUser) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth phải nằm trong <AuthProvider>')
  return context
}
