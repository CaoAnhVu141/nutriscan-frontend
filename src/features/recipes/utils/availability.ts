import type { IngredientAvailability } from '../types/recipe'

type AvailabilitySummary = {
  ingredientAvailability?: IngredientAvailability[]
  canCook?: boolean
}

export function formatQuantity(value: string | number | null) {
  if (value == null) return ''
  const raw = String(value)
  if (!/^-?\d+(\.\d+)?$/.test(raw)) return raw
  const [whole, fraction = ''] = raw.split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const decimals = fraction.replace(/0+$/, '')
  return decimals ? `${grouped},${decimals}` : grouped
}

function amount(value: string | number | null, unit: string | null) {
  const quantity = formatQuantity(value)
  return [quantity, unit].filter(Boolean).join(' ')
}

export function ingredientAvailabilityLabel(item: IngredientAvailability) {
  switch (item.status) {
    case 'enough':
      return 'Đủ trong tủ'
    case 'insufficient':
      return item.missingQuantity == null
        ? 'Thiếu số lượng'
        : `Thiếu ${amount(item.missingQuantity, item.unit)}`
    case 'missing':
      return item.requiredQuantity == null
        ? 'Chưa có trong tủ'
        : `Cần mua ${amount(item.requiredQuantity, item.unit)}`
    case 'unknown':
      return 'Chưa rõ số lượng'
  }
}

export function suggestionLabel(suggestion: AvailabilitySummary) {
  if (suggestion.canCook) return 'Đủ lượng để nấu'
  const availability = suggestion.ingredientAvailability ?? []
  if (!availability.length) return 'Chưa có dữ liệu số lượng'

  const missing = availability.filter(
    item => item.status === 'missing' || item.status === 'insufficient',
  ).length
  const unknown = availability.filter(
    item => item.status === 'unknown',
  ).length

  if (missing && unknown) return `Thiếu ${missing} · ${unknown} chưa rõ lượng`
  if (missing) return `Thiếu ${missing} nguyên liệu`
  return 'Cần kiểm tra số lượng'
}

export function suggestionTone(suggestion: AvailabilitySummary) {
  if (suggestion.canCook) return 'enough'
  return suggestion.ingredientAvailability?.some(
    item => item.status === 'missing' || item.status === 'insufficient',
  ) ? 'missing' : 'unknown'
}
