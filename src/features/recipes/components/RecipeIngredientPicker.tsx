import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from '@/shared/components/Icons'
import './RecipeIngredientPicker.css'

export interface PantryPickerGroup {
  key: string
  name: string
  ids: number[]
  amounts: Map<string, number>
}

interface Props {
  groups: PantryPickerGroup[]
  selectedNames: string[]
  busy: boolean
  error: string
  onSelectionChange: (names: string[]) => void
  onGenerate: () => Promise<void>
  onClose: () => void
}

export function RecipeIngredientPicker({ groups, selectedNames, busy, error, onSelectionChange, onGenerate, onClose }: Props) {
  const [search, setSearch] = useState('')
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const selectedCount = groups.filter((group) => selectedNames.includes(group.key)).length
  const visibleGroups = groups.filter((group) => group.name.toLocaleLowerCase('vi-VN').includes(search.trim().toLocaleLowerCase('vi-VN')))

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const oldOverflow = document.body.style.overflow
    const root = document.getElementById('root')
    const wasInert = root?.inert ?? false
    document.body.style.overflow = 'hidden'
    if (root) root.inert = true
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = oldOverflow
      if (root) root.inert = wasInert
      opener?.focus()
    }
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')
      if (!controls?.length) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [busy, onClose])

  return createPortal(
    <div className="recipe-picker-backdrop" onMouseDown={(event) => { if (!busy && event.target === event.currentTarget) onClose() }}>
      <section ref={dialogRef} className="recipe-picker" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}>
        <div className="recipe-picker-handle" aria-hidden="true" />
        <header className="recipe-picker-header">
          <div>
            <span className="recipe-picker-eyebrow">GỢI Ý TỪ TỦ ĐỒ</span>
            <h2 id={titleId}>Chọn nguyên liệu</h2>
          </div>
          <button ref={closeRef} className="recipe-picker-close" type="button" aria-label="Đóng chọn nguyên liệu" aria-disabled={busy} onClick={() => { if (!busy) onClose() }}>
            <CloseIcon width={20} height={20} aria-hidden="true" />
          </button>
        </header>
        <p id={descriptionId} className="recipe-picker-description">Chọn nguyên liệu bạn muốn dùng hôm nay. Nguyên liệu bỏ chọn sẽ không được dùng trong gợi ý.</p>

        <div className="recipe-picker-search">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
          <input type="search" aria-label="Tìm nguyên liệu trong tủ" placeholder="Tìm nguyên liệu…" value={search} disabled={busy} onChange={(event) => setSearch(event.target.value)} />
        </div>

        <div className="recipe-picker-toolbar">
          <span><strong>{selectedCount}</strong> / {groups.length} nguyên liệu đã chọn</span>
          <button type="button" disabled={busy} onClick={() => onSelectionChange(selectedCount === groups.length ? [] : groups.map((group) => group.key))}>
            {selectedCount === groups.length ? 'Bỏ chọn hết' : 'Chọn tất cả'}
          </button>
        </div>

        <div className="recipe-picker-list" aria-label="Nguyên liệu còn hạn trong tủ">
          {visibleGroups.length === 0 ? (
            <p className="recipe-picker-empty">Không tìm thấy nguyên liệu phù hợp.</p>
          ) : visibleGroups.map((group) => {
            const checked = selectedNames.includes(group.key)
            return <label className="recipe-picker-item" data-selected={checked} key={group.key}>
              <span className="recipe-picker-item-copy">
                <strong>{group.name}</strong>
                <small>{[...group.amounts].map(([unit, amount]) => `${amount.toLocaleString('vi-VN')} ${unit}`).join(' · ')}{group.ids.length > 1 ? ` · ${group.ids.length} lô` : ''}</small>
              </span>
              <input type="checkbox" checked={checked} disabled={busy} onChange={(event) => onSelectionChange(event.target.checked ? [...selectedNames, group.key] : selectedNames.filter((name) => name !== group.key))} />
            </label>
          })}
        </div>

        <footer className="recipe-picker-footer">
          {error && <p className="recipe-picker-error" role="alert">{error}</p>}
          <button className="recipe-picker-submit" type="button" disabled={busy || selectedCount === 0} onClick={() => void onGenerate()}>
            {busy ? 'Đang tạo món cho bạn…' : selectedCount === 0 ? 'Chọn nguyên liệu để tiếp tục' : `Gợi ý món với ${selectedCount} nguyên liệu`}
            {!busy && selectedCount > 0 && <span aria-hidden="true">→</span>}
          </button>
          <small>AI sẽ dựa trên lượng thực có trong các lô đã chọn.</small>
        </footer>
      </section>
    </div>,
    document.body,
  )
}
