export type RecipeCategory = 'quick' | 'vegetarian' | 'protein'

export interface CatalogRecipe {
  id: string
  name: string
  description: string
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
  steps: { id: number; stepNumber: number; instruction: string; durationMinutes: number | null }[]
}

export interface RecipeSuggestion {
  recipe: SavedRecipe
  matchScore: number
  missingIngredients: string[]
  unknownIngredients?: string[]
  ingredientAvailability?: IngredientAvailability[]
  canCook?: boolean
  dislikedUsed: string[]
  nutritionCoverage: number
}

export interface IngredientAvailability {
  name: string
  status: 'enough' | 'insufficient' | 'missing' | 'unknown'
  requiredQuantity: string | number | null
  availableQuantity: string | number | null
  missingQuantity: string | number | null
  unit: string | null
}
