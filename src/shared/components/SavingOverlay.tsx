import './SavingOverlay.css'

export function SavingOverlay({ label = 'Đang lưu…' }: { label?: string }) {
  return (
    <div className="saving-overlay" role="status" aria-live="polite">
      <div className="saving-box">
        <span className="saving-spinner" aria-hidden="true" />
        <span className="saving-label">{label}</span>
      </div>
    </div>
  )
}
