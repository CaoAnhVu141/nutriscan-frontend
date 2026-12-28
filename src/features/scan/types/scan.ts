import type { IngredientCategory, IngredientPayload } from '@/features/pantry/types/pantry'
export interface DetectedIngredient {
  name: string
  category: IngredientCategory
  confidence: number
  quantity: number | string | null
  unit: string | null
}
export interface ScanResult { detectedIngredients: DetectedIngredient[]; totalDetected: number }
export type ScanRow = IngredientPayload & {
  confidence: number
  selected: boolean
  quantityDetected: boolean
  manual?: boolean
}
