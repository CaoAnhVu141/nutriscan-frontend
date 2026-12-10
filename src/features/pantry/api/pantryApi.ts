import { apiRequest } from '@/shared/api/httpClient'
import type {
  Ingredient,
  IngredientPayload,
  KitchenTool,
  KitchenToolPayload,
  ShoppingItem,
  ShoppingItemPayload,
} from '../types/pantry'

async function getAll<T>(path: string): Promise<T[]> {
  const items: T[] = []
  const limit = 100

  for (let offset = 0; ; offset += limit) {
    const page = await apiRequest<T[]>(
      `${path}?offset=${offset}&limit=${limit}`,
    )
    items.push(...page)
    if (page.length < limit) return items
  }
}

function createResource<T, P>(path: string) {
  return {
    list: () => getAll<T>(path),

    get: (id: number) =>
      apiRequest<T>(`${path}/${id}`),

    create: (body: P) =>
      apiRequest<T>(path, {
        method: 'POST',
        body,
      }),

    update: (id: number, body: Partial<P>) =>
      apiRequest<T>(`${path}/${id}`, {
        method: 'PATCH',
        body,
      }),

    remove: (id: number) =>
      apiRequest<null>(`${path}/${id}`, {
        method: 'DELETE',
      }),
  }
}

export const ingredientApi =
  createResource<Ingredient, IngredientPayload>(
    '/pantry/ingredients',
  )

export const kitchenToolApi =
  createResource<KitchenTool, KitchenToolPayload>(
    '/pantry/kitchen-tools',
  )

export const shoppingItemApi =
  createResource<ShoppingItem, ShoppingItemPayload>(
    '/pantry/shopping-items',
  )
