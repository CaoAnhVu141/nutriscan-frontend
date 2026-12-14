import { formatKcal } from '@/features/nutrition/constants/nutritionMeta'

const SIZE = 132
const STROKE = 12
const RADIUS = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/**
 * Vòng tiến độ calo: đã ăn / mục tiêu. Khi vượt mục tiêu, viền chuyển
 * sang màu cảnh báo. Số liệu cũng hiện bằng chữ, không chỉ bằng vòng.
 */
export function CalorieRing({
  consumed,
  goal,
  progressPercent,
}: {
  consumed: number
  goal: number | null
  progressPercent: number | null
}) {
  const hasGoal = goal != null && goal > 0
  const percent = hasGoal
    ? (progressPercent ?? Math.round((consumed / goal) * 100))
    : 0
  const clamped = Math.min(percent, 100)
  const over = hasGoal && consumed > goal

  const dash = hasGoal
    ? (clamped / 100) * CIRCUMFERENCE
    : 0

  return (
    <div className="calorie-ring">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        width={SIZE}
        height={SIZE}
        role="img"
        aria-label={
          hasGoal
            ? `Đã nạp ${formatKcal(consumed)} trên ${formatKcal(goal)} kcal, ${percent}%`
            : `Đã nạp ${formatKcal(consumed)} kcal`
        }
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--macro-track)"
          strokeWidth={STROKE}
        />
        {hasGoal ? (
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={over ? 'var(--color-warning)' : 'var(--color-primary)'}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            className="calorie-ring-arc"
          />
        ) : null}
      </svg>

      <div className="calorie-ring-center">
        <span className="calorie-ring-value">{formatKcal(consumed)}</span>
        <span className="calorie-ring-unit">
          {hasGoal ? `/ ${formatKcal(goal)} kcal` : 'kcal'}
        </span>
      </div>
    </div>
  )
}
