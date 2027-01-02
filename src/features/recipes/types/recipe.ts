export type RecipeCategory = 'quick' | 'vegetarian' | 'protein'

export interface CatalogRecipe {
  id: string
  name: string
  description: string
  imageUrl?: string | null
  minutes: number
  servings: number
  category: RecipeCategory[]
  ingredients: string[]
  steps: string[]
  tone: 'sage' | 'peach' | 'gold'
}

export interface SavedRecipe {
  id: number
  title: string
  description: string | null
  imageUrl?: string | null
  servings: number
  prepMinutes: number | null
  cookMinutes: number | null
  isFavorite: boolean
  caloriesPerServing?: string | number | null
  proteinG?: string | number | null
  carbsG?: string | number | null
  fatG?: string | number | null
  ingredientAvailability?: IngredientAvailability[]
  canCook?: boolean
  ingredients: { id: number; name: string; quantity: string | number | null; unit: string | null; isAvailable: boolean; note: string | null }[]
  steps: {
    id: number
    stepNumber: number
    instruction: string
    durationMinutes: number | null
    ingredientUses?: { name: string; quantity: string | number; unit: string }[]
    completionCue?: string | null
  }[]
}

export interface RecipeSuggestion {
  recipe: SavedRecipe
  matchScore: number
  missingIngredients: string[]
  unknownIngredients?: string[]
  expiringIngredientsUsed?: string[]
  ingredientAvailability?: IngredientAvailability[]
  canCook?: boolean
  dislikedUsed: string[]
  nutritionCoverage: number
  availableIngredients?: string[]
  explanation?: string
  nutritionContext?: { consumedCalories: string; remainingCalories: string | null; goalCalories: number | null; proteinConsumedG: string; carbsConsumedG: string; fatConsumedG: string } | null
}

export interface IngredientAvailability {
  name: string
  status: 'enough' | 'insufficient' | 'missing' | 'unknown'
  requiredQuantity: string | number | null
  availableQuantity: string | number | null
  missingQuantity: string | number | null
  unit: string | null
}

export interface RecipeCookIngredientRequest {
  recipeIngredientId: number
  quantity: string
  unit: string
}

export interface RecipeCookRequest {
  ingredients: RecipeCookIngredientRequest[]
}

export interface PantryDeduction {
  pantryIngredientId: number
  name: string
  quantity: string | number
  unit: string
  expiryDate: string
}

export interface RecipeCookPreview {
  recipeId: number
  canCook: boolean
  items: {
    recipeIngredientId: number
    name: string
    requestedQuantity: string | number
    unit: string
    availableQuantity: string | number
    missingQuantity: string | number
    deductions: PantryDeduction[]
  }[]
}

export interface RecipeCookResult {
  recipe: SavedRecipe
  deductions: PantryDeduction[]
}

export type RecipeRating = 'good' | 'difficult' | 'dislike'
export type RecipeFeedbackReason = 'too_spicy' | 'taste' | 'ingredient' | 'time' | 'other'

export interface RecipeFeedback {
  id: number
  recipeId: number
  rating: RecipeRating
  reason: RecipeFeedbackReason | null
  note: string | null
  updatedAt: string
}

export interface RecipeFeedbackPayload {
  rating: RecipeRating
  reason: RecipeFeedbackReason | null
  note: string | null
}
