import { apiRequest } from '@/shared/api/httpClient'
import type { ApiResponse } from '@/features/auth/types/auth'
import type {
  CurrentUser,
  IngredientRestriction,
  EditableUserProfile,
} from '@/features/user/types/user'

export function fetchCurrentUser() {
  return apiRequest<ApiResponse<CurrentUser>>('/users/me')
}

export function updateMyAccount(payload: {
  fullName?: string
  avatarUrl?: string
}) {
  return apiRequest<ApiResponse<CurrentUser>>('/users/me', {
    method: 'PATCH',
    body: payload,
  })
}

export function updateMyProfile(payload: Partial<EditableUserProfile>) {
  return apiRequest<ApiResponse<CurrentUser>>('/users/me/profile', {
    method: 'PATCH',
    body: payload,
  })
}

export function replaceMyRestrictions(
  items: Pick<IngredientRestriction, 'ingredientName' | 'restrictionType'>[],
) {
  return apiRequest<ApiResponse<CurrentUser>>('/users/me/restrictions', {
    method: 'PUT',
    body: { items },
  })
}

export function replaceMyFavoriteCuisines(cuisineNames: string[]) {
  return apiRequest<ApiResponse<CurrentUser>>('/users/me/cuisines', {
    method: 'PUT',
    body: { cuisineNames },
  })
}
