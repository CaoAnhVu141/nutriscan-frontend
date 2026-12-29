import { useState } from 'react'
import './RecipeServingsControl.css'

interface Props {
  originalServings: number
  shownServings: number
  disabled: boolean
  onApply: (servings: number) => Promise<void>
}

export function RecipeServingsControl({ originalServings, shownServings, disabled, onApply }: Props) {
  const [draftState, setDraftState] = useState({ forServings: shownServings, value: String(shownServings) })
  const draft = draftState.forServings === shownServings ? draftState.value : String(shownServings)
  const setDraft = (value: string) => setDraftState({ forServings: shownServings, value })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function adjust(change: number) {
    const current = Number(draft)
    const next = Math.min(20, Math.max(1, (Number.isInteger(current) ? current : shownServings) + change))
    setDraft(String(next))
    setError('')
  }

  async function apply() {
    const servings = Number(draft)
    if (!Number.isInteger(servings) || servings < 1 || servings > 20) {
      setError('Số khẩu phần phải là số nguyên từ 1 đến 20.')
      return
    }
    if (servings === shownServings || loading || disabled) return
    setLoading(true)
    setError('')
    try {
      await onApply(servings)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tính lại được nguyên liệu. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="recipe-servings-control" aria-label="Điều chỉnh khẩu phần">
      <div className="recipe-servings-heading"><strong>Điều chỉnh khẩu phần</strong><span>Gốc: {originalServings} phần</span></div>
      <div className="recipe-servings-inputs">
        <button type="button" aria-label="Giảm một khẩu phần" disabled={disabled || loading || Number(draft) <= 1} onClick={() => adjust(-1)}>−</button>
        <input aria-label="Số khẩu phần muốn nấu" type="number" inputMode="numeric" min="1" max="20" step="1" value={draft} disabled={disabled || loading} onChange={(event) => { setDraft(event.target.value); setError('') }} />
        <button type="button" aria-label="Tăng một khẩu phần" disabled={disabled || loading || Number(draft) >= 20} onClick={() => adjust(1)}>+</button>
        <button type="button" className="recipe-servings-apply" disabled={disabled || loading || Number(draft) === shownServings} onClick={() => void apply()}>{loading ? 'Đang tính…' : 'Áp dụng'}</button>
      </div>
      <small>{shownServings === originalServings ? 'Chọn khẩu phần để tính lại lượng nguyên liệu.' : `Đang xem lượng cho ${shownServings} phần. Công thức gốc vẫn giữ ${originalServings} phần.`}</small>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
