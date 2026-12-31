import { ApiError, apiRequest } from '@/shared/api/httpClient'
import type { ApiResponse } from '@/features/auth/types/auth'
import type {
  DailyNutrition,
  MealLog,
  MealLogPayload,
  MealLogUpdatePayload,
  WeeklyNutrition,
  RecipeNutritionPreview,
} from '@/features/nutrition/types/nutrition'

export interface MealPhotoAnalysis {
  displayName: string
  servings: number | string
  caloriesKcal: number | string | null
  proteinG: number | string | null
  carbsG: number | string | null
  fatG: number | string | null
  confidence: number
  note: string | null
}

/** Các endpoint dưới đây luôn kèm data; thiếu nghĩa là backend sai hợp đồng. */
function unwrap<T>(response: ApiResponse<T>): T {
  if (response.data == null) {
    throw new ApiError('Máy chủ trả về dữ liệu rỗng. Vui lòng thử lại.')
  }
  return response.data
}

/** GET /nutrition/daily — tổng kết một ngày, kèm danh sách bữa đã ghi. */
export async function fetchDailyNutrition(logDate?: string) {
  const query = logDate ? `?logDate=${logDate}` : ''
  return unwrap(
    await apiRequest<ApiResponse<DailyNutrition>>(`/nutrition/daily${query}`),
  )
}

/** GET /nutrition/weekly — calo 7 ngày gần nhất. */
export async function fetchWeeklyNutrition(endDate?: string) {
  const query = endDate ? `?endDate=${endDate}` : ''
  return unwrap(
    await apiRequest<ApiResponse<WeeklyNutrition>>(`/nutrition/weekly${query}`),
  )
}

export async function fetchRecipeNutritionPreview(recipeId: number, servings: number) {
  return unwrap(await apiRequest<ApiResponse<RecipeNutritionPreview>>(
    `/nutrition/recipes/${recipeId}/preview?servings=${encodeURIComponent(servings)}`,
  ))
}

/** POST /nutrition/logs — ghi một bữa ăn. */
export async function createMealLog(payload: MealLogPayload) {
  return unwrap(
    await apiRequest<ApiResponse<MealLog>>('/nutrition/logs', {
      method: 'POST',
      body: payload,
    }),
  )
}

/** PATCH /nutrition/logs/{id} — sửa một bản ghi. */
export async function updateMealLog(id: number, payload: MealLogUpdatePayload) {
  return unwrap(
    await apiRequest<ApiResponse<MealLog>>(`/nutrition/logs/${id}`, {
      method: 'PATCH',
      body: payload,
    }),
  )
}

/** DELETE /nutrition/logs/{id} — xoá một bản ghi. */
export async function deleteMealLog(id: number) {
  await apiRequest<ApiResponse<null>>(`/nutrition/logs/${id}`, {
    method: 'DELETE',
  })
}

export async function analyzeMealPhoto(file: File) {
  const body = new FormData()
  body.append('image', file)
  return unwrap(await apiRequest<ApiResponse<MealPhotoAnalysis>>('/nutrition/meal-photo/analyze', { method: 'POST', body, timeoutMs: 90_000 }))
}
