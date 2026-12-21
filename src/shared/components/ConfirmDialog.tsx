import { useEffect, useId, useRef } from 'react'
import './ConfirmDialog.css'

export interface ConfirmOptions {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
}

/** Hộp thoại xác nhận dùng chung, thay cho window.confirm mặc định. */
export function ConfirmDialog({
  options,
  isBusy,
  onConfirm,
  onCancel,
}: {
  options: ConfirmOptions
  isBusy: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const confirmRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const messageId = useId()

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    confirmRef.current?.focus()
    return () => opener?.focus?.()
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) {
        onCancel()
        return
      }

      if (event.key !== 'Tab') return

      const focusables = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled)',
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
  }, [isBusy, onCancel])

  const tone = options.tone ?? 'danger'

  return (
    <div className="confirm-backdrop" role="presentation" onClick={isBusy ? undefined : onCancel}>
      <div
        ref={dialogRef}
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="confirm-title">
          {options.title}
        </h2>
        <p id={messageId} className="confirm-message">
          {options.message}
        </p>

        <div className="confirm-actions">
          <button
            type="button"
            className="confirm-cancel"
            onClick={onCancel}
            disabled={isBusy}
          >
            {options.cancelLabel ?? 'Huỷ'}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className="confirm-ok"
            data-tone={tone}
            onClick={onConfirm}
            disabled={isBusy}
          >
            {isBusy ? <span className="spinner" aria-hidden="true" /> : null}
            {options.confirmLabel ?? 'Xác nhận'}
          </button>
        </div>
      </div>
    </div>
  )
}
