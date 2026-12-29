import { useEffect, useRef, useState } from 'react'
import { recipeApi } from '../api/recipeApi'
import type { RecipeCookPreview, RecipeCookRequest, SavedRecipe } from '../types/recipe'
import { formatQuantity } from '../utils/availability'
import './RecipeCookPanel.css'

type Draft = {
  id: number
  name: string
  quantity: string
  unit: string
  selected: boolean
}

function makeDrafts(recipe: SavedRecipe): Draft[] {
  return recipe.ingredients.map((item) => ({
    id: item.id,
    name: item.name,
    quantity: item.quantity == null ? '' : String(item.quantity),
    unit: item.unit ?? '',
    selected: item.quantity != null && Number(item.quantity) > 0 && Boolean(item.unit?.trim()),
  }))
}

function expiryLabel(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

export function RecipeCookPanel({ recipe, disabled, cooked, reviewSignal, onReviewOpened, onCooked, onBusyChange }: { recipe: SavedRecipe; disabled: boolean; cooked: boolean; reviewSignal: number; onReviewOpened: () => void; onCooked: (updated: SavedRecipe) => void; onBusyChange: (busy: boolean) => void }) {
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLElement>(null)
  const handledReviewSignal = useRef(0)
  const [drafts, setDrafts] = useState<Draft[]>(() => makeDrafts(recipe))
  const [preview, setPreview] = useState<RecipeCookPreview | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (reviewSignal === 0 || handledReviewSignal.current === reviewSignal) return
    handledReviewSignal.current = reviewSignal
    queueMicrotask(() => {
      setDrafts(makeDrafts(recipe))
      setPreview(null)
      setError('')
      setOpen(true)
      onReviewOpened()
      requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    })
  }, [reviewSignal, recipe, onReviewOpened])

  function openReview() {
    setDrafts(makeDrafts(recipe))
    setPreview(null)
    setError('')
    setOpen(true)
  }

  function updateDraft(id: number, patch: Partial<Draft>) {
    setDrafts((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item))
    setPreview(null)
    setError('')
  }

  function buildRequest(): RecipeCookRequest | null {
    const selected = drafts.filter((item) => item.selected)
    if (!selected.length) {
      setError('Hãy chọn ít nhất một nguyên liệu đã dùng từ tủ.')
      return null
    }
    for (const item of selected) {
      const quantity = item.quantity.trim()
      if (!/^\d+(\.\d{1,3})?$/.test(quantity) || Number(quantity) <= 0 || Number(quantity) > 999999999.999 || !item.unit.trim() || item.unit.trim().length > 50) {
        setError(`Kiểm tra số lượng và đơn vị của “${item.name}” (tối đa 3 chữ số thập phân).`)
        return null
      }
    }
    return { ingredients: selected.map((item) => ({
      recipeIngredientId: item.id,
      quantity: item.quantity.trim(),
      unit: item.unit.trim(),
    })) }
  }

  async function checkStock() {
    const request = buildRequest()
    if (!request) return
    setLoading(true)
    onBusyChange(true)
    setError('')
    try {
      setPreview(await recipeApi.previewCook(recipe.id, request))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không kiểm tra được số lượng trong tủ.')
    } finally {
      setLoading(false)
      onBusyChange(false)
    }
  }

  async function confirmCook() {
    if (!preview?.canCook || saving) return
    const request = buildRequest()
    if (!request) return
    setSaving(true)
    onBusyChange(true)
    setError('')
    try {
      const result = await recipeApi.cook(recipe.id, request)
      onCooked(result.recipe)
      setOpen(false)
    } catch (cause) {
      setPreview(null)
      setError(`${cause instanceof Error ? cause.message : 'Không thể trừ nguyên liệu.'} Hãy kiểm tra lại trước khi xác nhận.`)
    } finally {
      setSaving(false)
      onBusyChange(false)
    }
  }

  return (
    <section ref={panelRef} className="recipe-cook" aria-label="Xác nhận nấu và trừ nguyên liệu">
      {!open && <button className="recipe-cook-open" type="button" disabled={disabled} onClick={openReview}>{cooked ? 'Nấu thêm lần nữa' : 'Đã nấu · trừ nguyên liệu'}</button>}
      {open && <div className="recipe-cook-review">
        <h3>Xác nhận lượng đã dùng</h3>
        <p>Chỉnh lượng thực tế. Bỏ chọn nguyên liệu không lấy từ tủ. Lô gần hết hạn được dùng trước.</p>
        {drafts.map((item) => <div className="recipe-cook-row" key={item.id}>
          <label className="recipe-cook-check"><input type="checkbox" checked={item.selected} disabled={loading || saving} onChange={(event) => updateDraft(item.id, { selected: event.target.checked })} /><span>{item.name}</span></label>
          <div className="recipe-cook-fields">
            <label>Số lượng đã dùng<input type="number" inputMode="decimal" min="0.001" max="999999999.999" step="0.001" value={item.quantity} disabled={!item.selected || loading || saving} onChange={(event) => updateDraft(item.id, { quantity: event.target.value })} /></label>
            <label>Đơn vị<input type="text" maxLength={50} value={item.unit} placeholder="g, kg, quả…" disabled={!item.selected || loading || saving} onChange={(event) => updateDraft(item.id, { unit: event.target.value })} /></label>
          </div>
        </div>)}
        {preview && <div className="recipe-cook-preview" role="status">
          <strong>{preview.canCook ? 'Các lô sẽ được trừ' : 'Tủ chưa đủ lượng đã chọn'}</strong>
          {preview.items.map((item) => <div className="recipe-cook-preview-item" key={item.recipeIngredientId}>
            <span>{item.name}: {formatQuantity(item.requestedQuantity)} {item.unit}</span>
            <small>Trong tủ: {formatQuantity(item.availableQuantity)} {item.unit}</small>
            {Number(item.missingQuantity) > 0 && <small className="recipe-cook-shortage">Thiếu {formatQuantity(item.missingQuantity)} {item.unit}</small>}
            {item.deductions.map((batch) => <small key={batch.pantryIngredientId}>Lô #{batch.pantryIngredientId} · trừ {formatQuantity(batch.quantity)} {batch.unit} · HSD {expiryLabel(batch.expiryDate)}</small>)}
          </div>)}
        </div>}
        {error && <p className="recipe-cook-error" role="alert">{error}</p>}
        <div className="recipe-cook-actions">
          {!preview && <button type="button" disabled={loading || saving} onClick={() => void checkStock()}>{loading ? 'Đang kiểm tra…' : 'Kiểm tra lượng trong tủ'}</button>}
          {preview?.canCook && <button type="button" disabled={saving} onClick={() => void confirmCook()}>{saving ? 'Đang trừ…' : 'Xác nhận Đã nấu'}</button>}
          {preview && !preview.canCook && <button type="button" onClick={() => setPreview(null)}>Chỉnh lại số lượng</button>}
          <button type="button" disabled={loading || saving} onClick={() => { setOpen(false); setPreview(null); setError('') }}>Huỷ</button>
        </div>
      </div>}
    </section>
  )
}
