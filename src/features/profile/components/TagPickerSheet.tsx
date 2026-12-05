import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { sameName } from '@/features/profile/constants/suggestions'
import { CloseIcon, PlusIcon } from '@/shared/components/Icons'

export interface TagPickerConfig {
  key: string
  title: string
  label: string
  placeholder: string
  tone: 'danger' | 'neutral' | 'primary'
  suggestions: readonly string[]
  current: string[]
}

export function TagPickerSheet({
  config,
  isSaving,
  onSubmit,
  onClose,
}: {
  config: TagPickerConfig
  isSaving: boolean
  onSubmit: (nextItems: string[]) => void
  onClose: () => void
}) {
  const [selected, setSelected] = useState<string[]>(config.current)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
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

      const focusables = formRef.current?.querySelectorAll<HTMLElement>(
        'input, button:not(:disabled)',
      )
      if (!focusables?.length) return

      const first = focusables[0]
      const last = focusables[focusables.length - 1]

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

  const trimmedQuery = query.trim()

  const visibleSuggestions = useMemo(() => {
    if (!trimmedQuery) return config.suggestions
    const needle = trimmedQuery.toLowerCase()
    return config.suggestions.filter((item) =>
      item.toLowerCase().includes(needle),
    )
  }, [config.suggestions, trimmedQuery])

  const canAddCustom =
    trimmedQuery.length > 0 &&
    !config.suggestions.some((item) => sameName(item, trimmedQuery)) &&
    !selected.some((item) => sameName(item, trimmedQuery))

  const toggle = (name: string) => {
    setSelected((current) =>
      current.some((item) => sameName(item, name))
        ? current.filter((item) => !sameName(item, name))
        : [...current, name],
    )
  }

  const addCustom = () => {
    if (!canAddCustom) return
    setSelected((current) => [...current, trimmedQuery])
    setQuery('')
    inputRef.current?.focus()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return
    onSubmit(selected)
  }

  const isChanged =
    selected.length !== config.current.length ||
    selected.some((item) => !config.current.some((prev) => sameName(prev, item)))

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <form
        ref={formRef}
        className="sheet picker-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={config.title}
        onClick={(event) => event.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2 className="sheet-title">{config.title}</h2>

        <div className="picker-field">
          <label className="profile-field-label" htmlFor="picker-input">
            {config.label}
          </label>
          <div className="input-shell">
            <input
              ref={inputRef}
              id="picker-input"
              type="text"
              value={query}
              placeholder={config.placeholder}
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                // Enter thêm tên tự gõ, không submit cả form.
                if (event.key === 'Enter' && canAddCustom) {
                  event.preventDefault()
                  addCustom()
                }
              }}
            />
            {canAddCustom ? (
              <button
                type="button"
                className="picker-add"
                onClick={addCustom}
                aria-label={`Thêm "${trimmedQuery}"`}
              >
                <PlusIcon className="icon" width={16} height={16} />
              </button>
            ) : null}
          </div>
        </div>

        {selected.length > 0 ? (
          <div className="picker-group">
            <span className="profile-field-label">Đã chọn ({selected.length})</span>
            <div className="chip-row">
              {selected.map((item) => (
                <span key={item} className="chip chip-tag" data-tone={config.tone}>
                  {item}
                  <button
                    type="button"
                    className="chip-remove"
                    aria-label={`Bỏ ${item}`}
                    onClick={() => toggle(item)}
                  >
                    <CloseIcon className="icon" width={13} height={13} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <div className="picker-group">
          <span className="profile-field-label">Gợi ý</span>
          {visibleSuggestions.length === 0 ? (
            <p className="field-message">
              Không có gợi ý khớp. Nhấn + để thêm "{trimmedQuery}".
            </p>
          ) : (
            <div className="chip-row picker-suggestions">
              {visibleSuggestions.map((item) => {
                const isOn = selected.some((picked) => sameName(picked, item))
                return (
                  <button
                    key={item}
                    type="button"
                    className="chip"
                    data-selected={isOn}
                    aria-pressed={isOn}
                    onClick={() => toggle(item)}
                  >
                    {item}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="sheet-actions">
          <button
            type="button"
            className="sheet-cancel"
            onClick={onClose}
            disabled={isSaving}
          >
            Huỷ
          </button>
          <button
            type="submit"
            className="primary-button"
            disabled={isSaving || !isChanged}
          >
            {isSaving ? <span className="spinner" aria-hidden="true" /> : null}
            {isSaving ? 'Đang lưu…' : 'Lưu'}
          </button>
        </div>
      </form>
    </div>
  )
}
