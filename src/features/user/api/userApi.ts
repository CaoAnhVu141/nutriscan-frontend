import { apiRequest } from '@/shared/api/httpClient'
import type { ApiResponse } from '@/features/auth/types/auth'
import type { CurrentUser, UserProfile } from '@/features/user/types/user'

export function fetchCurrentUser() {
    return apiRequest<ApiResponse<CurrentUser>>('/users/me')
}

export function updateMyProfile(payload: Partial<UserProfile>) {
    return apiRequest<ApiResponse<CurrentUser>>('/users/me/profile', {
        method: 'PATCH',
        body: payload,
    })
}