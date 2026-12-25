import { apiRequest } from '@/shared/api/httpClient'
import type { ApiResponse } from '@/features/auth/types/auth'
import type { Ingredient, IngredientPayload } from '@/features/pantry/types/pantry'
import type { ScanResult } from '../types/scan'
export async function scanImage(image: File) {
  const body = new FormData()
  body.append('image', image)
  const response = await apiRequest<ApiResponse<ScanResult>>('/pantry/scan', { method: 'POST', body })
  if (!response.data) throw new Error('Không có kết quả quét.')
  return response.data
}
export type ScannedIngredientSave = IngredientPayload & { mergeIntoId?: number }

export async function saveIngredients(ingredients: ScannedIngredientSave[]) {
  const response = await apiRequest<ApiResponse<Ingredient[]>>('/pantry/ingredients/bulk', { method: 'POST', body: { ingredients } })
  if (!response.data) throw new Error('Không có kết quả lưu.')
  return response.data
}
