import { useState } from 'react'
import { Link } from 'react-router-dom'
import { shoppingItemApi } from '@/features/pantry/api/pantryApi'
import type { ShoppingItem } from '@/features/pantry/types/pantry'
import type { IngredientAvailability } from '../types/recipe'
import { formatQuantity } from '../utils/availability'
import './RecipeShoppingList.css'

type Draft = {
  name: string
  quantity: string
  unit: string
  selected: boolean
}

function sameText(a: string, b: string) {
  return a.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN') === b.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN')
}

function createDrafts(items: IngredientAvailability[]): Draft[] {
  const drafts: Draft[] = []
  for (const item of items) {
    if (item.status !== 'missing' && item.status !== 'insufficient') continue
    const name = item.name.trim()
    const unit = item.unit?.trim() ?? ''
    const amount = item.missingQuantity ?? item.requiredQuantity
    const quantity = amount == null ? '' : String(amount)
    const existing = drafts.find((draft) => sameText(draft.name, name) && sameText(draft.unit, unit))
    if (existing) {
      const total = Number(existing.quantity) + Number(quantity)
      existing.quantity = existing.quantity && quantity ? String(Math.round(total * 1000) / 1000) : ''
    } else {
      drafts.push({ name, quantity, unit, selected: true })
    }
  }
  return drafts
}

function pendingAmount(items: ShoppingItem[], draft: Draft) {
  return items
    .filter((item) => item.status === 'pending' && sameText(item.name, draft.name) && sameText(item.unit, draft.unit))
    .reduce((total, item) => total + Number(item.quantity), 0)
}

interface Props {
  ingredients: IngredientAvailability[]
}

export function RecipeShoppingList({ ingredients }: Props) {
  const source = JSON.stringify(ingredients.map((item) => [item.name, item.status, item.requiredQuantity, item.missingQuantity, item.unit]))
  const [draftState, setDraftState] = useState(() => ({ source, drafts: createDrafts(ingredients) }))
  const drafts = draftState.source === source ? draftState.drafts : createDrafts(ingredients)
  const [pending, setPending] = useState<ShoppingItem[]>([])
  const [reviewState, setReviewState] = useState({ source, open: false })
  const reviewOpen = reviewState.source === source && reviewState.open
  const setReviewOpen = (open: boolean) => setReviewState({ source, open })
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [feedbackSource, setFeedbackSource] = useState(source)

  if (drafts.length === 0) return null

  function updateDraft(index: number, patch: Partial<Draft>) {
    setDraftState((current) => ({
      source,
      drafts: (current.source === source ? current.drafts : createDrafts(ingredients))
        .map((draft, position) => position === index ? { ...draft, ...patch } : draft),
    }))
    setFeedbackSource(source)
    setError('')
    setSuccess('')
  }

  async function openReview() {
    setReviewOpen(true)
    setFeedbackSource(source)
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      setPending(await shoppingItemApi.list())
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tải được danh sách cần mua.')
    } finally {
      setLoading(false)
    }
  }

  async function save() {
    setFeedbackSource(source)
    const selected = drafts.filter((item) => item.selected)
    if (!selected.length) {
      setError('Hãy chọn ít nhất một nguyên liệu.')
      return
    }
    for (const item of selected) {
      if (!item.name.trim() || !item.unit.trim() || !/^\d+(\.\d{1,3})?$/.test(item.quantity.trim()) || Number(item.quantity) <= 0 || Number(item.quantity) > 999999999.999) {
        setError(`Kiểm tra số lượng và đơn vị của “${item.name}” (tối đa 3 chữ số thập phân).`)
        return
      }
    }

    setSaving(true)
    setError('')
    let changed = 0
    try {
      // Đọc lại trước khi ghi để lần bấm sau không cộng trùng lượng đã lưu.
      const current = await shoppingItemApi.list()
      for (const item of selected) {
        const matches = current.filter((saved) => saved.status === 'pending' && sameText(saved.name, item.name) && sameText(saved.unit, item.unit))
        const alreadyPending = pendingAmount(current, item)
        const target = Number(item.quantity)
        if (alreadyPending >= target) continue
        if (matches.length) {
          const first = matches[0]
          const quantity = Math.round((Number(first.quantity) + target - alreadyPending) * 1000) / 1000
          if (quantity > 999999999.999) throw new Error(`Số lượng “${item.name}” vượt giới hạn cho phép.`)
          const updated = await shoppingItemApi.update(first.id, { quantity })
          current.splice(current.findIndex((saved) => saved.id === first.id), 1, updated)
        } else {
          current.push(await shoppingItemApi.create({
            name: item.name.trim(), quantity: target, unit: item.unit.trim(), status: 'pending',
          }))
        }
        changed += 1
      }
      setPending(current)
      setReviewOpen(false)
      setSuccess(changed > 0 ? `Đã cập nhật ${changed} nguyên liệu trong danh sách Cần mua.` : 'Danh sách Cần mua đã có đủ số lượng bạn chọn.')
    } catch (cause) {
      setError(`${changed > 0 ? `Đã lưu ${changed} nguyên liệu. ` : ''}${cause instanceof Error ? cause.message : 'Không thể cập nhật danh sách cần mua.'} Hãy thử lại.`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="recipe-shopping" aria-label="Nguyên liệu cần mua">
      <div className="recipe-shopping-heading">
        <strong>Còn thiếu {drafts.length} nguyên liệu</strong>
        <span>Thêm vào danh sách Cần mua</span>
      </div>
      {!reviewOpen ? (
        <button className="recipe-shopping-open" type="button" onClick={() => void openReview()}>
          Xem lượng cần mua
        </button>
      ) : (
        <div className="recipe-shopping-review">
          {loading ? <p role="status">Đang tải danh sách Cần mua…</p> : (
            <>
              <p>Chọn nguyên liệu và kiểm tra số lượng trước khi lưu.</p>
              {drafts.map((draft, index) => {
                const existing = pendingAmount(pending, draft)
                return (
                  <div className="recipe-shopping-row" key={`${draft.name}-${index}`}>
                    <label className="recipe-shopping-check">
                      <input type="checkbox" checked={draft.selected} disabled={saving} onChange={(event) => updateDraft(index, { selected: event.target.checked })} />
                      <span>{draft.name}</span>
                    </label>
                    <div className="recipe-shopping-fields">
                      <label>Số lượng cần mua
                        <input type="number" inputMode="decimal" min="0.001" max="999999999.999" step="0.001" value={draft.quantity} disabled={saving || !draft.selected} onChange={(event) => updateDraft(index, { quantity: event.target.value })} />
                      </label>
                      <label>Đơn vị
                        <input type="text" maxLength={50} value={draft.unit} disabled={saving || !draft.selected} onChange={(event) => updateDraft(index, { unit: event.target.value })} placeholder="g, quả…" />
                      </label>
                    </div>
                    {existing > 0 && <small>Đã có {formatQuantity(existing)} {draft.unit} chờ mua. Khi lưu sẽ bổ sung nếu chưa đủ.</small>}
                  </div>
                )
              })}
              <div className="recipe-shopping-actions">
                <button type="button" onClick={() => void save()} disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu vào Cần mua'}</button>
                <button type="button" onClick={() => { setReviewOpen(false); setError('') }} disabled={saving}>Đóng</button>
              </div>
            </>
          )}
        </div>
      )}
      {feedbackSource === source && error && <p className="recipe-shopping-error" role="alert">{error}</p>}
      {feedbackSource === source && success && <p className="recipe-shopping-success" role="status">{success} <Link to="/pantry?tab=shopping">Xem Cần mua →</Link></p>}
    </section>
  )
}
