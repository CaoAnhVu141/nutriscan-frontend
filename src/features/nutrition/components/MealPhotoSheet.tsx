import { useState } from 'react'
import { MEAL_TYPES } from '@/features/nutrition/constants/nutritionMeta'
import { analyzeMealPhoto } from '../api/nutritionApi'
import type { MealLogPayload, MealType } from '../types/nutrition'
import './MealPhotoSheet.css'

type Draft = { displayName: string; servings: string; caloriesKcal: string; proteinG: string; carbsG: string; fatG: string; note: string; mealType: MealType }
const empty: Draft = { displayName: '', servings: '1', caloriesKcal: '', proteinG: '', carbsG: '', fatG: '', note: '', mealType: 'lunch' }

export function MealPhotoSheet({ defaultType, logDate, isSaving, onClose, onSubmit }: { defaultType: MealType; logDate: string; isSaving: boolean; onClose: () => void; onSubmit: (payload: MealLogPayload) => void }) {
  const [draft, setDraft] = useState<Draft>({ ...empty, mealType: defaultType })
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [analyzed, setAnalyzed] = useState(false)
  const set = (key: keyof Draft, value: string) => setDraft((current) => ({ ...current, [key]: value }))

  async function analyze() {
    if (!file || busy) return
    setBusy(true); setError('')
    try {
      const result = await analyzeMealPhoto(file)
      setDraft((current) => ({ ...current, displayName: result.displayName, servings: String(result.servings), caloriesKcal: result.caloriesKcal == null ? '' : String(result.caloriesKcal), proteinG: result.proteinG == null ? '' : String(result.proteinG), carbsG: result.carbsG == null ? '' : String(result.carbsG), fatG: result.fatG == null ? '' : String(result.fatG), note: result.note ?? '' }))
      setAnalyzed(true)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Không phân tích được ảnh. Vui lòng thử lại.') }
    finally { setBusy(false) }
  }

  function submit() {
    const numberOrNull = (value: string) => value.trim() ? Number(value) : null
    const payload: MealLogPayload = { logDate, mealType: draft.mealType, displayName: draft.displayName.trim(), servings: Number(draft.servings), caloriesKcal: numberOrNull(draft.caloriesKcal), proteinG: numberOrNull(draft.proteinG), carbsG: numberOrNull(draft.carbsG), fatG: numberOrNull(draft.fatG), note: draft.note.trim() || 'Ước lượng từ ảnh' }
    if (!payload.displayName || !Number.isFinite(Number(payload.servings)) || Number(payload.servings) <= 0) { setError('Hãy nhập tên món và khẩu phần hợp lệ.'); return }
    onSubmit(payload)
  }

  return <div className="meal-photo-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy && !isSaving) onClose() }}>
    <section className="meal-photo-sheet" role="dialog" aria-modal="true" aria-labelledby="meal-photo-title">
      <header><div><span className="meal-photo-kicker">✦ DINH DƯỠNG TỪ ẢNH</span><h2 id="meal-photo-title">Thêm bữa ăn bằng ảnh</h2><p>AI chỉ ước lượng. Bạn hãy kiểm tra và sửa trước khi lưu.</p></div><button type="button" onClick={onClose} aria-label="Đóng" disabled={busy || isSaving}>×</button></header>
      {!analyzed ? <><label className="meal-photo-picker"><input type="file" accept="image/*" capture="environment" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError('') }} /><span>{file ? file.name : 'Chụp ảnh hoặc chọn ảnh món ăn'}</span><small>JPG, PNG · tối đa 10 MB</small></label>{error && <p className="meal-photo-error" role="alert">{error}</p>}<button className="meal-photo-primary" type="button" disabled={!file || busy} onClick={() => void analyze()}>{busy ? 'AI đang phân tích…' : 'Phân tích ảnh'}</button></> : <><div className="meal-photo-estimate"><strong>Đây là số liệu ước tính</strong><span>Hãy sửa lại nếu khẩu phần thực tế khác với ảnh.</span></div><div className="meal-photo-grid">{([['displayName','Tên món'],['servings','Khẩu phần'],['caloriesKcal','Calo (kcal)'],['proteinG','Protein (g)'],['carbsG','Carbs (g)'],['fatG','Chất béo (g)']] as const).map(([key, label]) => <label key={key}>{label}<input type={key === 'displayName' ? 'text' : 'number'} min={key === 'displayName' ? undefined : '0'} step="any" value={draft[key]} onChange={(event) => set(key, event.target.value)} /></label>)}</div><label className="meal-photo-field">Bữa ăn<select value={draft.mealType} onChange={(event) => set('mealType', event.target.value)}>{MEAL_TYPES.map((meal) => <option key={meal.value} value={meal.value}>{meal.label}</option>)}</select></label><label className="meal-photo-field">Ghi chú<textarea rows={2} value={draft.note} onChange={(event) => set('note', event.target.value)} placeholder="Ví dụ: ăn một nửa đĩa" /></label>{error && <p className="meal-photo-error" role="alert">{error}</p>}<button className="meal-photo-primary" type="button" disabled={isSaving} onClick={submit}>Ghi vào nhật ký</button><button className="meal-photo-secondary" type="button" disabled={isSaving} onClick={() => setAnalyzed(false)}>Chọn ảnh khác</button></>}
    </section>
  </div>
}
