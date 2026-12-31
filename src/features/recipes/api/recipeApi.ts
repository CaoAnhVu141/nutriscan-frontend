import { ApiError, apiRequest } from '@/shared/api/httpClient'
import type { ApiResponse } from '@/features/auth/types/auth'
import type { CatalogRecipe, RecipeCookPreview, RecipeCookRequest, RecipeCookResult, RecipeFeedback, RecipeFeedbackPayload, RecipeSuggestion, SavedRecipe } from '../types/recipe'

export interface CookingChatTurn { role: 'user' | 'assistant'; content: string }
export interface CookingQuestion { stepNumber: number; servings: number; question: string; history: CookingChatTurn[] }
export interface RecipeAdjustmentStep { stepNumber: number; instruction: string; durationMinutes: number | null; ingredientUses: { name: string; quantity: string | number; unit: string }[]; completionCue: string | null }
export interface RecipeAdjustmentResult { adjustment: string; steps: RecipeAdjustmentStep[] }
export interface RecipeStepPhotoCheck { assessment: string; status: 'in_progress' | 'nearly_ready' | 'needs_action' | 'unclear'; nextAction: string; confidence: number; warning: string | null }
export interface RecipeShoppingNeed { name: string; quantity: string | number | null; unit: string | null; recipeTitles: string[] }
export interface RecipeShoppingList { recipeCount: number; items: RecipeShoppingNeed[] }
export interface RecipeComparisonItem { recipeId: number; title: string; minutes: number | null; estimatedCost: string | number | null; availableCount: number; totalIngredientCount: number; missingCount: number; expiringCount: number; caloriesPerServing: string | number | null; proteinG: string | number | null }
export interface RecipeComparison { items: RecipeComparisonItem[]; conclusion: string }
export interface FoodChatTurn { role: 'user' | 'assistant'; content: string }

function unwrap<T>(response: ApiResponse<T>): T {
  if (response.data == null) throw new ApiError('Máy chủ trả về dữ liệu rỗng. Vui lòng thử lại.')
  return response.data
}

async function listSaved(): Promise<SavedRecipe[]> {
  const all: SavedRecipe[] = []
  const limit = 100
  for (let offset = 0; ; offset += limit) {
    const page = unwrap(await apiRequest<ApiResponse<SavedRecipe[]>>(`/recipes?offset=${offset}&limit=${limit}`))
    all.push(...page)
    if (page.length < limit) return all
  }
}

export const recipeApi = {
  catalog: async () => unwrap(await apiRequest<ApiResponse<CatalogRecipe[]>>('/recipes/catalog', { auth: false })),
  listSaved,
  listRecent: async () => unwrap(await apiRequest<ApiResponse<SavedRecipe[]>>('/recipes?offset=0&limit=3')),
  get: async (id: number) => unwrap(await apiRequest<ApiResponse<SavedRecipe>>(`/recipes/${id}`)),
  getFeedback: async (id: number) => unwrap(await apiRequest<ApiResponse<{ feedback: RecipeFeedback | null }>>(`/recipes/${id}/feedback`)),
  saveFeedback: async (id: number, body: RecipeFeedbackPayload) => unwrap(await apiRequest<ApiResponse<RecipeFeedback>>(`/recipes/${id}/feedback`, { method: 'PUT', body })),
  previewServings: async (id: number, servings: number) => unwrap(await apiRequest<ApiResponse<SavedRecipe>>(`/recipes/${id}/servings-preview?servings=${servings}`)),
  askCooking: async (id: number, body: CookingQuestion) => unwrap(await apiRequest<ApiResponse<{ answer: string }>>(`/recipes/${id}/ask`, { method: 'POST', body, timeoutMs: 90_000 })),
  adjustPreview: async (id: number, body: { situation: string; servings: number }) => unwrap(await apiRequest<ApiResponse<RecipeAdjustmentResult>>(`/recipes/${id}/adjust-preview`, { method: 'POST', body, timeoutMs: 90_000 })),
  checkStepPhoto: async (id: number, stepNumber: number, servings: number, file: File) => { const body = new FormData(); body.append('image', file); return unwrap(await apiRequest<ApiResponse<RecipeStepPhotoCheck>>(`/recipes/${id}/step-photo-check?stepNumber=${stepNumber}&servings=${servings}`, { method: 'POST', body, timeoutMs: 90_000 })) },
  shoppingList: async (recipeIds: number[]) => unwrap(await apiRequest<ApiResponse<RecipeShoppingList>>('/recipes/shopping-list', { method: 'POST', body: { recipeIds } })),
  compare: async (recipeIds: number[]) => unwrap(await apiRequest<ApiResponse<RecipeComparison>>('/recipes/compare', { method: 'POST', body: { recipeIds } })),
  foodChat: async (message: string, history: FoodChatTurn[]) => unwrap(await apiRequest<ApiResponse<{ answer: string }>>('/recipes/food-chat', { method: 'POST', body: { message, history }, timeoutMs: 90_000 })),
  generate: async (selectedIngredientIds?: number[], servings = 2, naturalLanguageRequest?: string) => unwrap(await apiRequest<ApiResponse<RecipeSuggestion[]>>('/recipes/generate', {
    method: 'POST', body: { servings, recipeCount: 3, extraIngredients: [], ...(selectedIngredientIds === undefined ? {} : { selectedIngredientIds }), naturalLanguageRequest }, timeoutMs: 90_000,
  })),
  toggleFavorite: async (id: number) => unwrap(await apiRequest<ApiResponse<SavedRecipe>>(`/recipes/${id}/favorite`, { method: 'PATCH' })),
  previewCook: async (id: number, body: RecipeCookRequest) => unwrap(await apiRequest<ApiResponse<RecipeCookPreview>>(`/recipes/${id}/cook/preview`, { method: 'POST', body })),
  cook: async (id: number, body: RecipeCookRequest) => unwrap(await apiRequest<ApiResponse<RecipeCookResult>>(`/recipes/${id}/cook`, { method: 'POST', body })),
  remove: async (id: number) => { await apiRequest<ApiResponse<null>>(`/recipes/${id}`, { method: 'DELETE' }) },
}
