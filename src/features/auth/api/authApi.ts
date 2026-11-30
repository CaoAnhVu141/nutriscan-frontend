import { postJson } from '@/shared/api/httpClient'
import type {
  ApiResponse,
  RegisteredUser,
  RegisterPayload,
} from '@/features/auth/types/auth'

export function registerAccount(payload: RegisterPayload) {
  return postJson<ApiResponse<RegisteredUser>, RegisterPayload>(
    '/auth/register',
    payload,
  )
}
