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
  ingredients: { id: number; name: string; quantity: string | number | null; unit: string | null; isAvailable: boolean; note: string | null }[]
  steps: { id: number; stepNumber: number; instruction: string; durationMinutes: number | null }[]
}

export interface RecipeSuggestion {
  recipe: SavedRecipe
  matchScore: number
  missingIngredients: string[]
  dislikedUsed: string[]
  nutritionCoverage: number
}
