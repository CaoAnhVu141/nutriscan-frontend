import { postJson } from '@/shared/api/httpClient'
import type {
  ApiResponse,
  RegisteredUser,
  RegisterPayload,
  LoginPayload,
  LoginResponse,
} from '@/features/auth/types/auth'

export function registerAccount(payload: RegisterPayload) {
  return postJson<ApiResponse<RegisteredUser>, RegisterPayload>(
    '/auth/register',
    payload,
  )
}

export function loginAccount(payload: LoginPayload) {
  return postJson<ApiResponse<LoginResponse>, LoginPayload>(
    '/auth/login',
    payload,
  )
}

export function googleLoginAccount(credential: string) {
  return postJson<
    ApiResponse<LoginResponse>,
    { credential: string }
  >('/auth/google', { credential })
}