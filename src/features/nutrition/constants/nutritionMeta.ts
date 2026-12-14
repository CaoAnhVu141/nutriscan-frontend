import type { MealType } from '@/features/nutrition/types/nutrition'

export interface MealTypeMeta {
  value: MealType
  label: string
}

/** Thứ tự hiển thị theo trình tự bữa trong ngày. */
export const MEAL_TYPES: MealTypeMeta[] = [
  { value: 'breakfast', label: 'Bữa sáng' },
  { value: 'lunch', label: 'Bữa trưa' },
  { value: 'dinner', label: 'Bữa tối' },
  { value: 'snack', label: 'Ăn vặt' },
]

export const MEAL_TYPE_LABEL: Record<MealType, string> = Object.fromEntries(
  MEAL_TYPES.map((item) => [item.value, item.label]),
) as Record<MealType, string>

export interface MacroMeta {
  key: 'proteinG' | 'carbsG' | 'fatG'
  label: string
  /** Biến màu trong index.css — không hardcode hex ở component. */
  colorVar: string
}

/**
 * Ba macro, mỗi cái một màu phân biệt kèm nhãn chữ rõ ràng —
 * không dựa vào riêng màu để truyền thông tin (rule Charts & Data).
 */
export const MACROS: MacroMeta[] = [
  { key: 'proteinG', label: 'Protein', colorVar: 'var(--macro-protein)' },
  { key: 'carbsG', label: 'Carbs', colorVar: 'var(--macro-carbs)' },
  { key: 'fatG', label: 'Fat', colorVar: 'var(--macro-fat)' },
]

/** Ép Decimal (chuỗi/số/null) về number an toàn. */
export function toNumber(value: number | string | null | undefined): number {
  if (value == null) return 0
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

/** "1 234" kiểu Việt. */
export function formatKcal(value: number | string | null | undefined): string {
  return Math.round(toNumber(value)).toLocaleString('vi-VN')
}

/** Làm gọn số gram: bỏ phần thập phân thừa. */
export function formatGram(value: number | string | null | undefined): string {
  const n = toNumber(value)
  return (Math.round(n * 10) / 10).toLocaleString('vi-VN')
}
