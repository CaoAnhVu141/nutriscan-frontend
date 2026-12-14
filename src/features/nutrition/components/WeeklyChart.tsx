import {
  formatKcal,
  toNumber,
} from '@/features/nutrition/constants/nutritionMeta'
import type { WeeklyNutrition } from '@/features/nutrition/types/nutrition'

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

function weekdayLabel(isoDate: string): string {
  const date = new Date(isoDate)
  return Number.isNaN(date.getTime()) ? '' : WEEKDAYS[date.getDay()]
}

function isToday(isoDate: string): boolean {
  return isoDate.slice(0, 10) === new Date().toISOString().slice(0, 10)
}

/**
 * Biểu đồ cột calo 7 ngày, kèm vạch mục tiêu nằm ngang nếu có.
 * Mỗi cột mang aria-label đầy đủ để đọc được bằng screen reader.
 */
export function WeeklyChart({ weekly }: { weekly: WeeklyNutrition }) {
  const goal = weekly.goalCalories
  const values = weekly.points.map((point) => toNumber(point.caloriesKcal))
  const ceiling = Math.max(...values, goal ?? 0, 1)
  const goalRatio = goal ? Math.min(goal / ceiling, 1) : null

  return (
    <div className="weekly-chart">
      <div className="weekly-plot">
        {goalRatio != null ? (
          <div
            className="weekly-goal-line"
            style={{ bottom: `calc(${goalRatio * 100}% + 22px)` }}
            aria-hidden="true"
          >
            <span className="weekly-goal-tag">Mục tiêu {formatKcal(goal)}</span>
          </div>
        ) : null}

        {weekly.points.map((point) => {
          const value = toNumber(point.caloriesKcal)
          const height = `${Math.round((value / ceiling) * 100)}%`
          const today = isToday(point.logDate)
          return (
            <div className="weekly-col" key={point.logDate}>
              <div className="weekly-bar-track">
                <div
                  className="weekly-bar"
                  data-today={today}
                  data-empty={value === 0}
                  style={{ height }}
                  role="img"
                  aria-label={`${weekdayLabel(point.logDate)}: ${formatKcal(value)} kcal`}
                />
              </div>
              <span className="weekly-day" data-today={today}>
                {weekdayLabel(point.logDate)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
