import { ApiError, apiRequest } from '@/shared/api/httpClient'
import type { ApiResponse } from '@/features/auth/types/auth'
import type {
  Ingredient,
  IngredientPayload,
  PantrySummary,
  KitchenTool,
  KitchenToolPayload,
  ShoppingItem,
  ShoppingItemPayload,
} from '../types/pantry'


async function getAll<T>(path: string): Promise<T[]> {
  const items: T[] = []
  const limit = 100

  for (let offset = 0; ; offset += limit) {
    const response = await apiRequest<ApiResponse<T[]>>(
      `${path}?offset=${offset}&limit=${limit}`,
    )
    const page = response.data ?? []
    items.push(...page)
    if (page.length < limit) return items
  }
}

function unwrap<T>(response: ApiResponse<T>): T {
  if (response.data == null) {
    throw new ApiError('Máy chủ trả về dữ liệu rỗng. Vui lòng thử lại.')
  }
  return response.data
}

function createResource<T, P>(path: string) {
  return {
    list: () => getAll<T>(path),

    get: async (id: number) =>
      unwrap(await apiRequest<ApiResponse<T>>(`${path}/${id}`)),

    create: async (body: P) =>
      unwrap(
        await apiRequest<ApiResponse<T>>(path, {
          method: 'POST',
          body,
        }),
      ),

    update: async (id: number, body: Partial<P>) =>
      unwrap(
        await apiRequest<ApiResponse<T>>(`${path}/${id}`, {
          method: 'PATCH',
          body,
        }),
      ),

    remove: async (id: number) => {
      await apiRequest<ApiResponse<null>>(`${path}/${id}`, {
        method: 'DELETE',
      })
    },
  }
}

export const ingredientApi =
  createResource<Ingredient, IngredientPayload>(
    '/pantry/ingredients',
  )

export const pantrySummaryApi = {
  get: async () => unwrap(await apiRequest<ApiResponse<PantrySummary>>('/pantry/summary')),
}

export const kitchenToolApi =
  createResource<KitchenTool, KitchenToolPayload>(
    '/pantry/kitchen-tools',
  )

export const shoppingItemApi =
  createResource<ShoppingItem, ShoppingItemPayload>(
    '/pantry/shopping-items',
  )
