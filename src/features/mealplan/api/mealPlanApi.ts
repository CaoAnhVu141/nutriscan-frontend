import { ApiError, apiRequest } from '@/shared/api/httpClient'
import type { ApiResponse } from '@/features/auth/types/auth'
import type { MealPlan, MealPlanRequest, PrepPlan } from '../types/mealPlan'

function unwrap<T>(response: ApiResponse<T>): T {
  if (!response.data) throw new ApiError('Máy chủ chưa trả về thực đơn. Vui lòng thử lại.')
  return response.data
}

export const mealPlanApi = {
  latest: async () => (await apiRequest<ApiResponse<MealPlan>>('/meal-plans/latest')).data,
  candidates: async (id: number) => (await apiRequest<ApiResponse<{ id: number; title: string }[]>>(`/meal-plans/${id}/candidates`)).data ?? [],
  create: async (body: MealPlanRequest) => unwrap(await apiRequest<ApiResponse<MealPlan>>('/meal-plans', { method: 'POST', body, timeoutMs: 120_000 })),
  regenerate: async (id: number) => unwrap(await apiRequest<ApiResponse<MealPlan>>(`/meal-plans/${id}/regenerate`, { method: 'POST', timeoutMs: 90_000 })),
  updateMeal: async (id: number, index: number, body: { recipeId?: number; locked?: boolean }) => unwrap(await apiRequest<ApiResponse<MealPlan>>(`/meal-plans/${id}/meals/${index}`, { method: 'PATCH', body })),
  remove: async (id: number) => { await apiRequest<ApiResponse<null>>(`/meal-plans/${id}`, { method: 'DELETE' }) },
  prepPlan: async (id: number) => unwrap(await apiRequest<ApiResponse<PrepPlan>>(`/meal-plans/${id}/prep-plan`, { method: 'POST', timeoutMs: 90_000 })),
}
