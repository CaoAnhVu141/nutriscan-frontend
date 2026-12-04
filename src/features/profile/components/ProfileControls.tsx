import type { ReactNode } from 'react'
import type { ChipOption } from '@/features/profile/constants/profileOptions'
import { ChevronRightIcon, CloseIcon, PlusIcon } from '@/shared/components/Icons'

/** Khối nội dung có tiêu đề ngoài card, giống các nhóm trong mockup. */
export function ProfileSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="profile-section">
      <h2 className="profile-section-title">{title}</h2>
      <div className="profile-card">{children}</div>
    </section>
  )
}

/** Nhãn nhỏ phía trên một nhóm lựa chọn, kèm chú thích tuỳ chọn. */
export function FieldGroup({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="profile-field">
      <span className="profile-field-label">
        {label}
        {hint ? <span className="profile-field-hint"> · {hint}</span> : null}
      </span>
      {children}
    </div>
  )
}

/** Nhóm chip chọn một giá trị (độ cay, chế độ ăn, giới tính…). */
export function ChipSelect<TValue extends string>({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string
  hint?: string
  options: ChipOption<TValue>[]
  value: TValue | null
  onChange: (next: TValue) => void
}) {
  return (
    <FieldGroup label={label} hint={hint}>
      <div className="chip-row" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className="chip"
            data-selected={option.value === value}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </FieldGroup>
  )
}

/** Danh sách chip tự nhập được (dị ứng, không thích, ẩm thực yêu thích). */
export function ChipTagList({
  label,
  hint,
  tone,
  items,
  onRemove,
  onAdd,
}: {
  label: string
  hint?: string
  tone: 'danger' | 'neutral' | 'primary'
  items: string[]
  onRemove: (item: string) => void
  onAdd: () => void
}) {
  return (
    <FieldGroup label={label} hint={hint}>
      <div className="chip-row">
        {items.map((item) => (
          <span key={item} className="chip chip-tag" data-tone={tone}>
            {item}
            <button
              type="button"
              className="chip-remove"
              aria-label={`Bỏ ${item}`}
              onClick={() => onRemove(item)}
            >
              <CloseIcon className="icon" width={13} height={13} />
            </button>
          </span>
        ))}
        <button type="button" className="chip chip-add" onClick={onAdd}>
          <PlusIcon className="icon" width={13} height={13} />
          Thêm
        </button>
      </div>
    </FieldGroup>
  )
}

/** Dòng label — value, bấm vào để sửa. */
export function ValueRow({
  label,
  value,
  note,
  onClick,
}: {
  label: string
  value: string
  note?: string
  onClick?: () => void
}) {
  return (
    <button type="button" className="profile-row" onClick={onClick}>
      <span className="profile-row-label">{label}</span>
      <span className="profile-row-value">
        {note ? <span className="profile-row-note">{note}</span> : null}
        {value}
      </span>
    </button>
  )
}

/** Dòng điều hướng có icon và số đếm ở cuối trang. */
export function LinkRow({
  icon,
  label,
  count,
  tone,
  onClick,
}: {
  icon: ReactNode
  label: string
  count?: number
  tone?: 'danger'
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      className="profile-link-row"
      data-tone={tone}
      onClick={onClick}
    >
      <span className="profile-link-icon">{icon}</span>
      <span className="profile-link-label">{label}</span>
      {count === undefined ? null : (
        <span className="profile-link-count">{count}</span>
      )}
      {tone === 'danger' ? null : (
        <ChevronRightIcon className="icon profile-link-chevron" width={16} height={16} />
      )}
    </button>
  )
}
