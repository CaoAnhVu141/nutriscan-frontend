import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MEAL_TYPES } from '@/features/nutrition/constants/nutritionMeta'
import type {
  MealLog,
  MealLogPayload,
  MealType,
} from '@/features/nutrition/types/nutrition'

interface FormState {
  mealType: MealType
  displayName: string
  servings: string
  caloriesKcal: string
  proteinG: string
  carbsG: string
  fatG: string
  note: string
}

function toForm(log: MealLog | null, defaultType: MealType): FormState {
  if (!log) {
    return {
      mealType: defaultType,
      displayName: '',
      servings: '1',
      caloriesKcal: '',
      proteinG: '',
      carbsG: '',
      fatG: '',
      note: '',
    }
  }
  const str = (v: number | string | null) => (v == null ? '' : String(v))
  return {
    mealType: log.mealType,
    displayName: log.displayName,
    servings: str(log.servings),
    caloriesKcal: str(log.caloriesKcal),
    proteinG: str(log.proteinG),
    carbsG: str(log.carbsG),
    fatG: str(log.fatG),
    note: str(log.note),
  }
}

/** Số không bắt buộc: rỗng -> null, sai -> null. */
function optionalNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function MealLogSheet({
  editing,
  defaultType,
  isSaving,
  onSubmit,
  onClose,
}: {
  editing: MealLog | null
  defaultType: MealType
  isSaving: boolean
  onSubmit: (payload: MealLogPayload) => void
  onClose: () => void
}) {
  const [form, setForm] = useState<FormState>(() => toForm(editing, defaultType))
  const [error, setError] = useState('')
  const firstRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    firstRef.current?.focus()
  }, [])

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    return () => opener?.focus?.()
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      const nodes = formRef.current?.querySelectorAll<HTMLElement>(
        'input, textarea, button:not(:disabled)',
      )
      if (!nodes?.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    setError('')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return

    const name = form.displayName.trim()
    if (!name) {
      setError('Vui lòng nhập tên món.')
      firstRef.current?.focus()
      return
    }

    const servings = Number(form.servings)
    if (!Number.isFinite(servings) || servings <= 0 || servings > 20) {
      setError('Khẩu phần phải từ 0 đến 20.')
      return
    }

    onSubmit({
      mealType: form.mealType,
      displayName: name,
      servings,
      caloriesKcal: optionalNumber(form.caloriesKcal),
      proteinG: optionalNumber(form.proteinG),
      carbsG: optionalNumber(form.carbsG),
      fatG: optionalNumber(form.fatG),
      note: form.note.trim() || null,
    })
  }

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <form
        ref={formRef}
        className="sheet meal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={editing ? 'Sửa bữa ăn' : 'Thêm bữa ăn'}
        onClick={(event) => event.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2 className="sheet-title">{editing ? 'Sửa bữa ăn' : 'Thêm bữa ăn'}</h2>

        <div className="meal-field">
          <span className="profile-field-label">Loại bữa</span>
          <div className="chip-row" role="group" aria-label="Loại bữa">
            {MEAL_TYPES.map((meal) => (
              <button
                key={meal.value}
                type="button"
                className="chip"
                data-selected={form.mealType === meal.value}
                aria-pressed={form.mealType === meal.value}
                onClick={() => set('mealType', meal.value)}
              >
                {meal.label}
              </button>
            ))}
          </div>
        </div>

        <div className="meal-field">
          <label className="profile-field-label" htmlFor="meal-name">
            Tên món
          </label>
          <div className="input-shell">
            <input
              ref={firstRef}
              id="meal-name"
              type="text"
              value={form.displayName}
              placeholder="Cơm gà, phở bò…"
              autoComplete="off"
              onChange={(event) => set('displayName', event.target.value)}
            />
          </div>
        </div>

        <div className="meal-grid">
          <div className="meal-field">
            <label className="profile-field-label" htmlFor="meal-servings">
              Khẩu phần
            </label>
            <div className="input-shell">
              <input
                id="meal-servings"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.5"
                value={form.servings}
                onChange={(event) => set('servings', event.target.value)}
              />
            </div>
          </div>
          <div className="meal-field">
            <label className="profile-field-label" htmlFor="meal-kcal">
              Calo (kcal)
            </label>
            <div className="input-shell">
              <input
                id="meal-kcal"
                type="number"
                inputMode="decimal"
                min="0"
                value={form.caloriesKcal}
                placeholder="—"
                onChange={(event) => set('caloriesKcal', event.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="meal-grid meal-grid-3">
          <div className="meal-field">
            <label className="profile-field-label" htmlFor="meal-protein">
              Protein
            </label>
            <div className="input-shell">
              <input
                id="meal-protein"
                type="number"
                inputMode="decimal"
                min="0"
                value={form.proteinG}
                placeholder="g"
                onChange={(event) => set('proteinG', event.target.value)}
              />
            </div>
          </div>
          <div className="meal-field">
            <label className="profile-field-label" htmlFor="meal-carbs">
              Carbs
            </label>
            <div className="input-shell">
              <input
                id="meal-carbs"
                type="number"
                inputMode="decimal"
                min="0"
                value={form.carbsG}
                placeholder="g"
                onChange={(event) => set('carbsG', event.target.value)}
              />
            </div>
          </div>
          <div className="meal-field">
            <label className="profile-field-label" htmlFor="meal-fat">
              Fat
            </label>
            <div className="input-shell">
              <input
                id="meal-fat"
                type="number"
                inputMode="decimal"
                min="0"
                value={form.fatG}
                placeholder="g"
                onChange={(event) => set('fatG', event.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="meal-field">
          <label className="profile-field-label" htmlFor="meal-note">
            Ghi chú
          </label>
          <div className="input-shell">
            <input
              id="meal-note"
              type="text"
              value={form.note}
              placeholder="Tuỳ chọn"
              autoComplete="off"
              onChange={(event) => set('note', event.target.value)}
            />
          </div>
        </div>

        {error ? <p className="field-message field-error">{error}</p> : null}

        <div className="sheet-actions">
          <button
            type="button"
            className="sheet-cancel"
            onClick={onClose}
            disabled={isSaving}
          >
            Huỷ
          </button>
          <button type="submit" className="primary-button" disabled={isSaving}>
            {isSaving ? <span className="spinner" aria-hidden="true" /> : null}
            {isSaving ? 'Đang lưu…' : 'Lưu'}
          </button>
        </div>
      </form>
    </div>
  )
}
