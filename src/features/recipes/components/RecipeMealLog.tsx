import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { createMealLog } from '@/features/nutrition/api/nutritionApi'
import { MEAL_TYPES } from '@/features/nutrition/constants/nutritionMeta'
import { RecipeNutritionEditor } from '@/features/nutrition/components/RecipeNutritionEditor'
import { nutritionPayload, useRecipeNutritionDraft } from '@/features/nutrition/hooks/useRecipeNutritionDraft'
import type { MealType } from '@/features/nutrition/types/nutrition'
import type { CatalogRecipe, SavedRecipe } from '../types/recipe'
import './RecipeMealLog.css'

function localToday() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function RecipeMealLog({ recipe }: { recipe: CatalogRecipe | SavedRecipe }) {
  const [open, setOpen] = useState(false)
  const [mealType, setMealType] = useState<MealType>('lunch')
  const [servings, setServings] = useState('1')
  const [manualNutrition, setManualNutrition] = useState({ caloriesKcal: '', proteinG: '', carbsG: '', fatG: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const recipeId = typeof recipe.id === 'number' ? recipe.id : undefined
  const isSavedRecipe = recipeId !== undefined
  const recipeName = 'title' in recipe ? recipe.title : recipe.name
  const estimate = useRecipeNutritionDraft(recipeId ?? null, servings, open && isSavedRecipe)
  const eaten = Number(servings)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || estimate.loading) return
    if (!Number.isFinite(eaten) || eaten <= 0 || eaten > 20) {
      setError('Nhập số khẩu phần đã ăn lớn hơn 0 và không quá 20.')
      return
    }
    const nutrition: Record<keyof typeof manualNutrition, number | null> = {
      caloriesKcal: null, proteinG: null, carbsG: null, fatG: null,
    }
    if (!isSavedRecipe) {
      for (const key of Object.keys(manualNutrition) as (keyof typeof manualNutrition)[]) {
        const raw = manualNutrition[key].trim()
        if (raw && (!/^\d+(\.\d+)?$/.test(raw) || !Number.isFinite(Number(raw)))) {
          setError('Thông tin dinh dưỡng phải là số không âm.')
          return
        }
        nutrition[key] = raw ? Number(raw) : null
      }
    } else {
      const edited = nutritionPayload(estimate.values)
      if (!edited) {
        setError('Số liệu dinh dưỡng phải là số không âm, hoặc để trống nếu chưa rõ.')
        return
      }
      Object.assign(nutrition, edited)
    }
    setSaving(true)
    setError('')
    try {
      await createMealLog({
        ...(isSavedRecipe ? { recipeId, ...nutrition } : nutrition),
        mealType,
        servings: eaten,
        logDate: localToday(),
        displayName: recipeName,
      })
      setSaved(true)
      setOpen(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể ghi bữa ăn. Vui lòng thử lại.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="recipe-meal-log" aria-label="Ghi món vào nhật ký dinh dưỡng">
      {!open && !saved && <button className="recipe-meal-log-open" type="button" onClick={() => setOpen(true)}>Ghi món đã ăn vào nhật ký</button>}
      {open && <form onSubmit={(event) => void submit(event)}>
        <strong>Ghi bữa ăn hôm nay</strong>
        <p>Chọn bữa và số khẩu phần bạn đã ăn.</p>
        <fieldset className="recipe-meal-type" disabled={saving}>
          <legend>Loại bữa</legend>
          <div className="recipe-meal-options">
            {MEAL_TYPES.map((item) => (
              <label key={item.value}>
                <input type="radio" name="recipe-meal-type" value={item.value} checked={mealType === item.value} onChange={() => setMealType(item.value)} />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="recipe-meal-servings">Khẩu phần đã ăn
          <input type="number" inputMode="decimal" min="0.1" max="20" step="0.1" value={servings} disabled={saving} onChange={(event) => { setServings(event.target.value); setError('') }} />
        </label>
        {isSavedRecipe ? <RecipeNutritionEditor values={estimate.values} preview={estimate.preview} loading={estimate.loading} error={estimate.error} disabled={saving} onChange={estimate.setValue} onRetry={estimate.retry} /> : (
          <div className="recipe-meal-log-nutrition">
            <p>Món tham khảo chưa có dữ liệu dinh dưỡng. Nhập tổng lượng bạn đã ăn nếu biết; có thể để trống.</p>
            {([
              ['caloriesKcal', 'Calo (kcal)'], ['proteinG', 'Đạm (g)'],
              ['carbsG', 'Tinh bột (g)'], ['fatG', 'Chất béo (g)'],
            ] as const).map(([key, label]) => <label key={key}>{label}
              <input type="number" inputMode="decimal" min="0" step="0.01" value={manualNutrition[key]} disabled={saving} onChange={(event) => { setManualNutrition(current => ({ ...current, [key]: event.target.value })); setError('') }} />
            </label>)}
          </div>
        )}
        <small>Ghi nhật ký không trừ nguyên liệu trong tủ.</small>
        {error && <p className="recipe-meal-log-error" role="alert">{error}</p>}
        <div className="recipe-meal-log-actions">
          <button type="submit" disabled={saving || estimate.loading}>{saving ? 'Đang ghi…' : 'Xác nhận ghi bữa ăn'}</button>
          <button type="button" disabled={saving} onClick={() => { setOpen(false); setError('') }}>Huỷ</button>
        </div>
      </form>}
      {saved && <p className="recipe-meal-log-success" role="status">Đã ghi “{recipeName}” vào nhật ký hôm nay. <Link to="/nutrition">Xem nhật ký →</Link></p>}
    </section>
  )
}
