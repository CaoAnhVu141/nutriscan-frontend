import type { Ingredient } from '../types/pantry'

export interface LowStockItem {
  name: string
  available: number
  missing: number
  threshold: number
  unit: string
}

// Ngưỡng mặc định cho lời nhắc trong ứng dụng; chỉ áp dụng với đơn vị biết cách so sánh.
const COUNT_UNITS = new Set(['quả', 'củ', 'cây', 'cái', 'gói', 'hộp', 'chai'])

function unitSpec(unit: string): { key: string; factor: number; threshold: number; displayUnit: string } | null {
  const normalized = unit.trim().toLocaleLowerCase('vi-VN')
  if (normalized === 'g' || normalized === 'kg') return { key: 'mass', factor: normalized === 'kg' ? 1000 : 1, threshold: 100, displayUnit: 'g' }
  if (normalized === 'ml' || normalized === 'l' || normalized === 'lít') return { key: 'volume', factor: normalized === 'ml' ? 1 : 1000, threshold: 100, displayUnit: 'ml' }
  if (COUNT_UNITS.has(normalized)) return { key: normalized, factor: 1, threshold: 2, displayUnit: normalized }
  return null
}

export function convertQuantity(quantity: number, fromUnit: string, toUnit: string): number | null {
  const from = unitSpec(fromUnit)
  const to = unitSpec(toUnit)
  return from && to && from.key === to.key ? quantity * from.factor / to.factor : null
}

export function getLowStockItems(ingredients: Ingredient[], today = new Date()): LowStockItem[] {
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const groups = new Map<string, LowStockItem>()

  for (const item of ingredients) {
    if (item.expiryDate.slice(0, 10) < todayKey) continue
    const spec = unitSpec(item.unit)
    const quantity = Number(item.quantity)
    if (!spec || !Number.isFinite(quantity) || quantity <= 0) continue
    const key = `${item.name.trim().toLocaleLowerCase('vi-VN').replace(/\s+/g, ' ')}|${spec.key}`
    const existing = groups.get(key)
    if (existing) existing.available += quantity * spec.factor
    else groups.set(key, { name: item.name.trim(), available: quantity * spec.factor, missing: 0, threshold: spec.threshold, unit: spec.displayUnit })
  }

  return [...groups.values()]
    .filter((item) => item.available < item.threshold)
    .map((item) => ({ ...item, missing: Number((item.threshold - item.available).toFixed(3)) }))
    .sort((a, b) => a.available / a.threshold - b.available / b.threshold)
}
