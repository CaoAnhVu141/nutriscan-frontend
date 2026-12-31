export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

/** Backend trả Decimal dưới dạng chuỗi số; ép Number() trước khi tính. */
export type Decimalish = number | string

export interface MealLog {
  id: number
  userId: number
  logDate: string
  mealType: MealType
  recipeId: number | null
  displayName: string
  servings: Decimalish
  caloriesKcal: Decimalish | null
  proteinG: Decimalish | null
  carbsG: Decimalish | null
  fatG: Decimalish | null
  note: string | null
  createdAt: string
  updatedAt: string
}

export interface MealTypeSummary {
  mealType: MealType
  caloriesKcal: Decimalish
  itemCount: number
}

export interface DailyNutrition {
  logDate: string
  consumedCalories: Decimalish
  proteinG: Decimalish
  carbsG: Decimalish
  fatG: Decimalish
  goalCalories: number | null
  remainingCalories: Decimalish | null
  progressPercent: number | null
  byMealType: MealTypeSummary[]
  logs: MealLog[]
}

export interface DailyCaloriePoint {
  logDate: string
  caloriesKcal: Decimalish
}

export interface WeeklyNutrition {
  points: DailyCaloriePoint[]
  goalCalories: number | null
  averageCalories: Decimalish
}

export interface RecipeNutritionPreview {
  recipeId: number
  servings: Decimalish
  caloriesKcal: Decimalish | null
  proteinG: Decimalish | null
  carbsG: Decimalish | null
  fatG: Decimalish | null
  coveragePercent: number
  skippedIngredients: string[]
}

/** Payload tạo một bản ghi bữa ăn. */
export interface MealLogPayload {
  logDate?: string | null
  mealType: MealType
  recipeId?: number | null
  displayName: string
  servings?: number
  caloriesKcal?: number | null
  proteinG?: number | null
  carbsG?: number | null
  fatG?: number | null
  note?: string | null
}

export type MealLogUpdatePayload = Partial<MealLogPayload>
