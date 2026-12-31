import { useEffect, useState } from 'react'
import { fetchRecipeNutritionPreview } from '../api/nutritionApi'
import type { RecipeNutritionPreview } from '../types/nutrition'

export type NutritionKey = 'caloriesKcal' | 'proteinG' | 'carbsG' | 'fatG'
export type NutritionDraft = Record<NutritionKey, string>

const EMPTY: NutritionDraft = { caloriesKcal: '', proteinG: '', carbsG: '', fatG: '' }

export function nutritionPayload(values: NutritionDraft): Record<NutritionKey, number | null> | null {
  const output = {} as Record<NutritionKey, number | null>
  for (const key of Object.keys(EMPTY) as NutritionKey[]) {
    const raw = values[key].trim()
    if (raw && (!/^\d+(\.\d+)?$/.test(raw) || !Number.isFinite(Number(raw)) || Number(raw) > 99999999.99)) return null
    output[key] = raw ? Number(raw) : null
  }
  return output
}

export function useRecipeNutritionDraft(recipeId: number | null, servings: string, enabled: boolean) {
  const [values, setValues] = useState<NutritionDraft>(EMPTY)
  const [preview, setPreview] = useState<RecipeNutritionPreview | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const count = Number(servings)
    if (!enabled || recipeId == null || !Number.isFinite(count) || count <= 0 || count > 20) return
    let active = true
    queueMicrotask(() => {
      if (!active) return
      setLoading(true)
      setError('')
      setPreview(null)
    })
    void fetchRecipeNutritionPreview(recipeId, count)
      .then((result) => {
        if (!active) return
        setPreview(result)
        setValues({
          caloriesKcal: result.caloriesKcal == null ? '' : String(result.caloriesKcal),
          proteinG: result.proteinG == null ? '' : String(result.proteinG),
          carbsG: result.carbsG == null ? '' : String(result.carbsG),
          fatG: result.fatG == null ? '' : String(result.fatG),
        })
      })
      .catch((cause) => {
        if (!active) return
        setPreview(null)
        setValues(EMPTY)
        setError(cause instanceof Error ? cause.message : 'Không tải được ước tính dinh dưỡng.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [recipeId, servings, enabled, version])

  function setValue(key: NutritionKey, value: string) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const count = Number(servings)
  const waitingForPreview = enabled && recipeId != null && Number.isFinite(count) && count > 0 && count <= 20 && !error &&
    (preview == null || Number(preview.servings) !== count)

  return { values, setValue, preview, loading: loading || waitingForPreview, error, retry: () => { setError(''); setVersion((current) => current + 1) } }
}
