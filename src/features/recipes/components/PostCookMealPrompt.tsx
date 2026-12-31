import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { createMealLog } from '@/features/nutrition/api/nutritionApi'
import { MEAL_TYPES } from '@/features/nutrition/constants/nutritionMeta'
import { RecipeNutritionEditor } from '@/features/nutrition/components/RecipeNutritionEditor'
import { nutritionPayload, useRecipeNutritionDraft } from '@/features/nutrition/hooks/useRecipeNutritionDraft'
import type { MealType } from '@/features/nutrition/types/nutrition'
import { CloseIcon } from '@/shared/components/Icons'
import type { SavedRecipe } from '../types/recipe'
import './PostCookMealPrompt.css'

function localToday() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function PostCookMealPrompt({ recipe, onClose }: { recipe: SavedRecipe; onClose: () => void }) {
  const [stage, setStage] = useState<'offer' | 'form' | 'saved'>('offer')
  const [mealType, setMealType] = useState<MealType>('lunch')
  const [servings, setServings] = useState('1')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const panelRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const nutrition = useRecipeNutritionDraft(recipe.id, servings, stage === 'form')

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const root = document.getElementById('root')
    const wasInert = root?.inert ?? false
    const oldOverflow = document.body.style.overflow
    if (root) root.inert = true
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
      if (event.key !== 'Tab') return
      const controls = panelRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled), input:not(:disabled), a[href]')
      if (!controls?.length) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = oldOverflow
      if (root) root.inert = wasInert
      opener?.focus()
    }
  }, [onClose])

  async function saveMeal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || nutrition.loading) return
    const eaten = Number(servings)
    if (!Number.isFinite(eaten) || eaten <= 0 || eaten > 20) {
      setError('Nhập khẩu phần đã ăn lớn hơn 0 và không quá 20.')
      return
    }
    const values = nutritionPayload(nutrition.values)
    if (!values) {
      setError('Số liệu dinh dưỡng phải là số không âm, hoặc để trống nếu chưa rõ.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await createMealLog({ recipeId: recipe.id, displayName: recipe.title, mealType, servings: eaten, logDate: localToday(), ...values })
      setStage('saved')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không ghi được bữa ăn. Vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div className="post-cook-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose() }}>
      <section ref={panelRef} className="post-cook-panel" role="dialog" aria-modal="true" aria-labelledby="post-cook-title">
        <div className="post-cook-heading"><span className="post-cook-icon" aria-hidden="true">✓</span><button ref={closeRef} type="button" disabled={saving} onClick={onClose} aria-label="Đóng"><CloseIcon width={19} height={19} aria-hidden="true" /></button></div>
        {stage === 'offer' && <>
          <span className="post-cook-eyebrow">ĐÃ NẤU XONG</span>
          <h2 id="post-cook-title">Ghi món vào Dinh dưỡng?</h2>
          <p>Đã trừ nguyên liệu dùng cho <strong>{recipe.title}</strong> khỏi tủ. Nếu bạn đã ăn, hãy ghi số khẩu phần thực tế để cập nhật calo hôm nay.</p>
          <div className="post-cook-actions"><button type="button" onClick={() => setStage('form')}>Ghi bữa ăn</button><button type="button" onClick={onClose}>Để sau</button></div>
        </>}
        {stage === 'form' && <form onSubmit={(event) => void saveMeal(event)}>
          <span className="post-cook-eyebrow">NHẬT KÝ DINH DƯỠNG</span>
          <h2 id="post-cook-title">Bạn đã ăn bao nhiêu?</h2>
          <p>Chỉ ghi phần bạn thực sự đã ăn. Phần còn lại có thể ghi vào bữa khác sau.</p>
          <label htmlFor="post-cook-type">Bữa ăn</label>
          <select id="post-cook-type" value={mealType} disabled={saving} onChange={(event) => setMealType(event.target.value as MealType)}>{MEAL_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select>
          <label htmlFor="post-cook-servings">Số khẩu phần đã ăn</label>
          <input id="post-cook-servings" type="number" inputMode="decimal" min="0.1" max="20" step="0.1" value={servings} disabled={saving} onChange={(event) => { setServings(event.target.value); setError('') }} />
          <RecipeNutritionEditor values={nutrition.values} preview={nutrition.preview} loading={nutrition.loading} error={nutrition.error} disabled={saving} onChange={nutrition.setValue} onRetry={nutrition.retry} />
          {error && <p className="post-cook-error" role="alert">{error}</p>}
          <div className="post-cook-actions"><button type="submit" disabled={saving || nutrition.loading}>{saving ? 'Đang ghi…' : 'Ghi vào Dinh dưỡng'}</button><button type="button" disabled={saving} onClick={onClose}>Để sau</button></div>
        </form>}
        {stage === 'saved' && <>
          <span className="post-cook-eyebrow">ĐÃ GHI BỮA ĂN</span>
          <h2 id="post-cook-title">Nhật ký đã cập nhật</h2>
          <p><strong>{recipe.title}</strong> đã được ghi vào Dinh dưỡng hôm nay.</p>
          <div className="post-cook-actions"><Link to="/nutrition" onClick={onClose}>Xem Dinh dưỡng</Link><button type="button" onClick={onClose}>Đóng</button></div>
        </>}
      </section>
    </div>,
    document.body,
  )
}
