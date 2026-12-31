import { useState } from 'react'
import { CloseIcon } from '@/shared/components/Icons'
import { recipeApi, type RecipeAdjustmentResult } from '../api/recipeApi'
import type { SavedRecipe } from '../types/recipe'
import './RecipeAdjustmentSheet.css'

const options = [
  { label: 'Chỉ có 15 phút', value: 'Tôi chỉ có 15 phút để nấu món này.' },
  { label: 'Không có lò', value: 'Tôi không có lò nướng, hãy đổi sang cách nấu bằng chảo hoặc nồi.' },
  { label: 'Nấu cho trẻ em', value: 'Tôi nấu cho trẻ em: giảm cay, giảm mặn và ưu tiên cách làm an toàn.' },
  { label: 'Ít dầu', value: 'Hãy điều chỉnh món này thành phiên bản ít dầu.' },
]

export function RecipeAdjustmentSheet({ recipe, onClose, onApply }: { recipe: SavedRecipe; onClose: () => void; onApply: (result: RecipeAdjustmentResult) => void }) {
  const [selected, setSelected] = useState('')
  const [custom, setCustom] = useState('')
  const [result, setResult] = useState<RecipeAdjustmentResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const situation = custom.trim() || selected

  async function generate() {
    if (!situation || busy) return
    setBusy(true); setError('')
    try { setResult(await recipeApi.adjustPreview(recipe.id, { situation, servings: recipe.servings })) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa tạo được bản điều chỉnh. Vui lòng thử lại.') }
    finally { setBusy(false) }
  }

  return <div className="recipe-adjust-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section className="recipe-adjust-sheet" role="dialog" aria-modal="true" aria-labelledby="recipe-adjust-title">
      <header><div><span className="recipe-adjust-kicker">✦ ĐIỀU CHỈNH BẰNG AI</span><h2 id="recipe-adjust-title">Nấu theo tình huống của bạn</h2><p>Giữ món quen thuộc, đổi cách nấu cho phù hợp hơn.</p></div><button type="button" onClick={onClose} aria-label="Đóng"><CloseIcon width={19} height={19} aria-hidden="true" /></button></header>
      {!result ? <>
        <div className="recipe-adjust-options">{options.map((item) => <button key={item.label} type="button" className={selected === item.value ? 'is-selected' : ''} onClick={() => { setSelected(item.value); setCustom('') }}>{item.label}</button>)}</div>
        <label htmlFor="recipe-adjust-custom">Yêu cầu khác</label><textarea id="recipe-adjust-custom" rows={3} maxLength={120} value={custom} onChange={(event) => { setCustom(event.target.value); setSelected('') }} placeholder="Ví dụ: làm mềm hơn cho người lớn tuổi…" />
        {error && <p className="recipe-adjust-error" role="alert">{error}</p>}
        <button className="recipe-adjust-submit" type="button" disabled={!situation || busy} onClick={() => void generate()}>{busy ? 'AI đang điều chỉnh…' : 'Tạo bản điều chỉnh'}</button>
      </> : <>
        <div className="recipe-adjust-result"><span>Đã điều chỉnh theo</span><strong>{result.adjustment}</strong><p>Đây là bản xem trước. Công thức gốc vẫn được giữ nguyên.</p></div>
        <ol className="recipe-adjust-steps">{result.steps.map((step) => <li key={step.stepNumber}><b>Bước {step.stepNumber}</b><p>{step.instruction}</p>{step.durationMinutes ? <small>{step.durationMinutes} phút</small> : null}</li>)}</ol>
        <div className="recipe-adjust-actions"><button type="button" onClick={() => setResult(null)}>Chọn tình huống khác</button><button className="recipe-adjust-submit" type="button" onClick={() => onApply(result)}>Áp dụng vào chế độ nấu</button></div>
      </>}
    </section>
  </div>
}
