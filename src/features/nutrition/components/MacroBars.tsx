import {
  MACROS,
  formatGram,
  toNumber,
} from '@/features/nutrition/constants/nutritionMeta'
import type { DailyNutrition } from '@/features/nutrition/types/nutrition'

/**
 * Ba thanh macro. Mỗi thanh có nhãn chữ + số gram, màu chỉ là phần bổ trợ
 * nên người không phân biệt màu vẫn đọc được (rule Charts & Data).
 */
export function MacroBars({ daily }: { daily: DailyNutrition }) {
  const values = MACROS.map((macro) => toNumber(daily[macro.key]))
  const max = Math.max(...values, 1)

  return (
    <div className="macro-bars">
      {MACROS.map((macro, index) => {
        const grams = values[index]
        const width = `${Math.round((grams / max) * 100)}%`
        return (
          <div className="macro-row" key={macro.key}>
            <span className="macro-label">{macro.label}</span>
            <div className="macro-track">
              <div
                className="macro-fill"
                style={{ width, background: macro.colorVar }}
              />
            </div>
            <span className="macro-value">{formatGram(grams)}g</span>
          </div>
        )
      })}
    </div>
  )
}
