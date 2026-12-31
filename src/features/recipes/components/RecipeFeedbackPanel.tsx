import { useEffect, useState, type FormEvent } from 'react'
import { recipeApi } from '../api/recipeApi'
import type { RecipeFeedbackReason, RecipeRating } from '../types/recipe'
import './RecipeFeedbackPanel.css'

const RATINGS: { value: RecipeRating; label: string; help: string }[] = [
  { value: 'good', label: 'Ngon', help: 'Gợi ý món tương tự' },
  { value: 'difficult', label: 'Khó nấu', help: 'Ưu tiên món đơn giản' },
  { value: 'dislike', label: 'Không thích', help: 'Giảm món giống vậy' },
]

const REASONS: Record<RecipeRating, { value: RecipeFeedbackReason; label: string }[]> = {
  good: [
    { value: 'taste', label: 'Hợp khẩu vị' },
    { value: 'ingredient', label: 'Thích nguyên liệu' },
    { value: 'time', label: 'Nhanh, dễ làm' },
  ],
  difficult: [
    { value: 'time', label: 'Tốn thời gian' },
    { value: 'ingredient', label: 'Khó chuẩn bị nguyên liệu' },
    { value: 'other', label: 'Lý do khác' },
  ],
  dislike: [
    { value: 'too_spicy', label: 'Quá cay' },
    { value: 'taste', label: 'Không hợp khẩu vị' },
    { value: 'ingredient', label: 'Không thích nguyên liệu' },
    { value: 'other', label: 'Lý do khác' },
  ],
}

export function RecipeFeedbackPanel({ recipeId }: { recipeId: number }) {
  const [rating, setRating] = useState<RecipeRating | null>(null)
  const [reason, setReason] = useState<RecipeFeedbackReason | null>(null)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let active = true
    recipeApi.getFeedback(recipeId)
      .then(({ feedback }) => {
        if (!active || !feedback) return
        setRating(feedback.rating)
        setReason(feedback.reason)
        setNote(feedback.note ?? '')
        setSaved(true)
      })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Không tải được đánh giá.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [recipeId])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!rating || saving) return
    setSaving(true)
    setError('')
    try {
      await recipeApi.saveFeedback(recipeId, { rating, reason, note: note.trim() || null })
      setSaved(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không lưu được đánh giá. Vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  return <section className="recipe-feedback" aria-labelledby="recipe-feedback-title">
    <div className="recipe-feedback-heading"><div><span>HỌC KHẨU VỊ CỦA BẠN</span><h3 id="recipe-feedback-title">Bạn đã thử món này?</h3></div><span className="recipe-feedback-mark" aria-hidden="true">✦</span></div>
    <p>Đánh giá của bạn giúp các lần gợi ý sau phù hợp hơn. Bạn có thể đổi ý bất cứ lúc nào.</p>
    {loading ? <p role="status">Đang tải đánh giá…</p> : <form onSubmit={(event) => void submit(event)}>
      <div className="recipe-feedback-options" role="group" aria-label="Đánh giá món ăn">
        {RATINGS.map((item) => <button key={item.value} type="button" aria-pressed={rating === item.value} disabled={saving} onClick={() => { if (rating !== item.value) { setRating(item.value); setReason(null); setNote('') }; setSaved(false); setError('') }}><strong>{item.label}</strong><small>{item.help}</small></button>)}
      </div>
      {rating && <>
        <label htmlFor={`feedback-reason-${recipeId}`}>Lý do <span>(không bắt buộc)</span></label>
        <select id={`feedback-reason-${recipeId}`} value={reason ?? ''} disabled={saving} onChange={(event) => { setReason(event.target.value ? event.target.value as RecipeFeedbackReason : null); setSaved(false) }}><option value="">Chọn nếu bạn muốn</option>{REASONS[rating].map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
        <label htmlFor={`feedback-note-${recipeId}`}>Ghi chú <span>(không bắt buộc)</span></label>
        <textarea id={`feedback-note-${recipeId}`} value={note} maxLength={200} rows={2} disabled={saving} placeholder="Ví dụ: sốt hơi mặn, muốn ít cay hơn…" onChange={(event) => { setNote(event.target.value); setSaved(false) }} />
        {error && <p className="recipe-feedback-error" role="alert">{error}</p>}
        {saved ? <p className="recipe-feedback-saved" role="status">Đã lưu đánh giá. Các gợi ý tiếp theo sẽ dùng phản hồi này.</p> : <button className="recipe-feedback-submit" type="submit" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu đánh giá'}</button>}
      </>}
      {!rating && error && <p className="recipe-feedback-error" role="alert">{error}</p>}
    </form>}
  </section>
}
