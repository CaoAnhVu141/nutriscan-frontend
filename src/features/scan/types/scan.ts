import type { IngredientCategory, IngredientPayload } from '@/features/pantry/types/pantry'
export interface DetectedIngredient { name: string; category: IngredientCategory; confidence: number }
export interface ScanResult { detectedIngredients: DetectedIngredient[]; totalDetected: number }
export type ScanRow = IngredientPayload & { confidence: number; selected: boolean }