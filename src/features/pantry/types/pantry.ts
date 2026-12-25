export type IngredientCategory =
  | 'vegetable' | 'fruit' | 'meat' | 'seafood'
  | 'dairy' | 'egg' | 'grain' | 'legume'
  | 'nut' | 'spice' | 'beverage' | 'other'

export type KitchenToolType =
  | 'cooking' | 'preparation' | 'storage'
  | 'measuring' | 'electrical' | 'other'

export type ShoppingItemStatus = 'pending' | 'purchased'

export interface PantryRecord {
  id: number
  userId: number
  name: string
  createdAt: string
  updatedAt: string
}

export interface Ingredient extends PantryRecord {
  quantity: number | string
  unit: string
  expiryDate: string
  category: IngredientCategory
}

export interface PantrySummary {
  totalIngredients: number
  expiredCount: number
  expiringSoonCount: number
  freshCount: number
  expiringInDays: number
  countByCategory: Partial<Record<IngredientCategory, number>>
  totalKitchenTools: number
  pendingShoppingItems: number
}

export interface KitchenTool extends PantryRecord {
  toolType: KitchenToolType
}

export interface ShoppingItem extends PantryRecord {
  quantity: number | string
  unit: string
  status: ShoppingItemStatus
}

export type IngredientPayload = Pick<
  Ingredient, 'name' | 'quantity' | 'unit' | 'expiryDate' | 'category'
>

export type KitchenToolPayload = Pick<
  KitchenTool, 'name' | 'toolType'
>

export type ShoppingItemPayload = Pick<
  ShoppingItem, 'name' | 'quantity' | 'unit' | 'status'
>
