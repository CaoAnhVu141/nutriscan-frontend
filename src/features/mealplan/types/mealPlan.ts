import type { MealType } from '@/features/nutrition/types/nutrition'

export type MealAvailability = 'enough' | 'insufficient' | 'unknown'

export interface MealPlanRequest {
  startDate: string
  days: number
  servings: number
  mealTypes: MealType[]
  maxMinutes: number | null
  budgetPerMeal: number | null
}

export interface PlannedIngredient {
  name: string
  unit: string | null
  requiredQuantity: string | number | null
  availableQuantity: string | number | null
  missingQuantity: string | number | null
  status: MealAvailability
}

export interface PlannedMeal {
  date: string
  mealType: MealType
  recipeId: number | null
  title: string
  servings: number
  minutes: number | null
  estimatedCost: string | number | null
  calories: string | number | null
  locked: boolean
  availability: MealAvailability
  ingredients: PlannedIngredient[]
}

export interface ShoppingNeed {
  name: string
  unit: string | null
  quantity: string | number | null
  needsReview: boolean
}

export interface MealPlan extends MealPlanRequest {
  id: number
  meals: PlannedMeal[]
  shopping: ShoppingNeed[]
  estimatedCost: string | number | null
  warnings: string[]
}

export type PrepPhase = 'wash' | 'cut' | 'marinate' | 'cook' | 'finish'
export interface PrepPlanTask { id: string; phase: PrepPhase; title: string; instruction: string; minutes: number; mealTitles: string[]; parallelizable: boolean; timerMinutes: number | null }
export interface PrepPlan { tasks: PrepPlanTask[]; totalMinutes: number; note: string }
