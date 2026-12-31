import type { NutritionDraft, NutritionKey } from '../hooks/useRecipeNutritionDraft'
import type { RecipeNutritionPreview } from '../types/nutrition'
import './RecipeNutritionEditor.css'

const FIELDS: { key: NutritionKey; label: string; unit: string }[] = [
  { key: 'caloriesKcal', label: 'Calo', unit: 'kcal' },
  { key: 'proteinG', label: 'Protein', unit: 'g' },
  { key: 'carbsG', label: 'Carbs', unit: 'g' },
  { key: 'fatG', label: 'Fat', unit: 'g' },
]

export function RecipeNutritionEditor({ values, preview, loading, error, disabled, onChange, onRetry }: {
  values: NutritionDraft
  preview: RecipeNutritionPreview | null
  loading: boolean
  error: string
  disabled: boolean
  onChange: (key: NutritionKey, value: string) => void
  onRetry: () => void
}) {
  return <div className="recipe-nutrition-editor">
    <strong>Dinh dưỡng cho phần đã ăn</strong>
    {loading ? <p role="status">Đang tính từ định lượng nguyên liệu…</p> : error ? <p role="alert">{error} <button type="button" onClick={onRetry}>Thử lại</button></p> : preview?.coveragePercent === 0 ? (
      <p>Chưa có dữ liệu cho nguyên liệu của món này. Bạn có thể nhập số liệu nếu biết; để trống nếu chưa rõ.</p>
    ) : preview && preview.coveragePercent < 100 ? (
      <p>Ước tính từ {preview.coveragePercent}% nguyên liệu. Chưa tính: {preview.skippedIngredients.join(', ')}. Hãy kiểm tra và chỉnh số liệu nếu bạn biết.</p>
    ) : <p>{preview ? 'Ước tính từ các nguyên liệu trong công thức. Bạn có thể chỉnh trước khi ghi.' : 'Nhập số liệu nếu bạn biết; để trống nếu chưa rõ.'}</p>}
    <div className="recipe-nutrition-fields">
      {FIELDS.map(({ key, label, unit }) => <label key={key}>{label} <span>({unit})</span>
        <input type="number" inputMode="decimal" min="0" max="99999999.99" step="0.01" value={values[key]} disabled={disabled || loading} onChange={(event) => onChange(key, event.target.value)} placeholder="Chưa rõ" />
      </label>)}
    </div>
  </div>
}
