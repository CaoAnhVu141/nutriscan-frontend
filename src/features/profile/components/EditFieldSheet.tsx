import { useEffect, useRef, useState, type FormEvent } from 'react'

export interface EditFieldConfig {
  key: string
  title: string
  inputType: 'text' | 'number' | 'date'
  initialValue: string
  unit?: string
  placeholder?: string
  validate?: (raw: string) => string | null
}


export function EditFieldSheet({
  config,
  isSaving,
  onSubmit,
  onClose,
}: {
  config: EditFieldConfig
  isSaving: boolean
  onSubmit: (raw: string) => void
  onClose: () => void
}) {
  const [value, setValue] = useState(config.initialValue)
  const [error, setError] = useState('')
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSaving) return

    const raw = value.trim()
    const message = config.validate?.(raw) ?? null
    if (message) {
      setError(message)
      return
    }

    onSubmit(raw)
  }

  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <form
        ref={formRef}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={config.title}
        onClick={(event) => event.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2 className="sheet-title">{config.title}</h2>

        <div className="input-shell" data-invalid={Boolean(error)}>
          <input
            ref={inputRef}
            type={config.inputType}
            inputMode={config.inputType === 'number' ? 'decimal' : undefined}
            value={value}
            placeholder={config.placeholder}
            onChange={(event) => {
              setValue(event.target.value)
              setError('')
            }}
          />
          {config.unit ? <span className="sheet-unit">{config.unit}</span> : null}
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
