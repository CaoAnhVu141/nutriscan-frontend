import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalorieRing } from '@/features/nutrition/components/CalorieRing'
import { MacroBars } from '@/features/nutrition/components/MacroBars'
import { MealIcon } from '@/features/nutrition/components/MealIcons'
import { MealLogSheet } from '@/features/nutrition/components/MealLogSheet'
import { MealPhotoSheet } from '@/features/nutrition/components/MealPhotoSheet'
import { WeeklyChart } from '@/features/nutrition/components/WeeklyChart'
import {
  MEAL_TYPES,
  formatGram,
  formatKcal,
  toNumber,
} from '@/features/nutrition/constants/nutritionMeta'
import {
  createMealLog,
  deleteMealLog,
  fetchDailyNutrition,
  fetchWeeklyNutrition,
  updateMealLog,
} from '@/features/nutrition/api/nutritionApi'
import type {
  DailyNutrition,
  MealLog,
  MealLogPayload,
  MealType,
  WeeklyNutrition,
} from '@/features/nutrition/types/nutrition'
import { ApiError } from '@/shared/api/httpClient'
import { AppPage } from '@/shared/components/AppPage'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { SavingOverlay } from '@/shared/components/SavingOverlay'
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from '@/shared/components/Icons'
import '@/shared/styles/sheet.css'
import './NutritionPage.css'

function localIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const TODAY = localIsoDate(new Date())

function addDays(isoDate: string, delta: number): string {
  const date = new Date(`${isoDate}T00:00:00`)
  date.setDate(date.getDate() + delta)
  return localIsoDate(date)
}

function humanDate(isoDate: string): string {
  if (isoDate === TODAY) return 'Hôm nay'
  if (isoDate === addDays(TODAY, -1)) return 'Hôm qua'
  const date = new Date(`${isoDate}T00:00:00`)
  return date.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })
}

export function NutritionPage() {
  const [logDate, setLogDate] = useState(TODAY)
  const [daily, setDaily] = useState<DailyNutrition | null>(null)
  const [weekly, setWeekly] = useState<WeeklyNutrition | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [saving, setSaving] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<MealLog | null>(null)
  const [defaultType, setDefaultType] = useState<MealType>('lunch')
  const [confirming, setConfirming] = useState<MealLog | null>(null)
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false)

  usePageTitle('Dinh dưỡng')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [dailyData, weeklyData] = await Promise.all([
        fetchDailyNutrition(logDate),
        fetchWeeklyNutrition(logDate),
      ])
      setDaily(dailyData)
      setWeekly(weeklyData)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Không tải được dữ liệu dinh dưỡng.',
      )
    } finally {
      setLoading(false)
    }
  }, [logDate])

  useEffect(() => {
    queueMicrotask(() => void load())
  }, [load])

  const logsByType = useMemo(() => {
    const map: Record<MealType, MealLog[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: [],
    }
    for (const log of daily?.logs ?? []) map[log.mealType].push(log)
    return map
  }, [daily])

  const caloriesByType = useMemo(() => {
    const map: Record<MealType, number> = {
      breakfast: 0,
      lunch: 0,
      dinner: 0,
      snack: 0,
    }
    for (const summary of daily?.byMealType ?? []) {
      map[summary.mealType] = toNumber(summary.caloriesKcal)
    }
    return map
  }, [daily])

  const mealsWithoutCalories = daily?.logs.filter((log) => log.caloriesKcal == null).length ?? 0

  // Hôm nay vẫn được ghi bữa ăn; chỉ khóa các ngày sau hôm nay.
  const isFuture = logDate > TODAY

  const openAdd = (mealType: MealType) => {
    setEditing(null)
    setDefaultType(mealType)
    setSheetOpen(true)
  }

  const openEdit = (log: MealLog) => {
    setEditing(log)
    setSheetOpen(true)
  }

  const submitMeal = async (payload: MealLogPayload) => {
    setSaving(true)
    setError('')
    try {
      if (editing) {
        await updateMealLog(editing.id, payload)
      } else {
        await createMealLog({ ...payload, logDate })
      }
      setSheetOpen(false)
      setPhotoSheetOpen(false)
      setEditing(null)
      await load()
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Không lưu được bữa ăn.',
      )
    } finally {
      setSaving(false)
    }
  }

  const removeMeal = async (log: MealLog) => {
    setSaving(true)
    setError('')
    try {
      await deleteMealLog(log.id)
      setConfirming(null)
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không xoá được bữa ăn.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppPage>
      <div className="nutrition-page">
        <header className="nutrition-header">
          <h1 className="nutrition-title">Dinh dưỡng</h1>
          <div className="date-nav">
            <button
              type="button"
              className="date-nav-btn"
              aria-label="Ngày trước"
              onClick={() => setLogDate((d) => addDays(d, -1))}
            >
              <ArrowLeftIcon width={18} height={18} />
            </button>
            <span className="date-nav-label">{humanDate(logDate)}</span>
            <button
              type="button"
              className="date-nav-btn"
              aria-label="Ngày sau"
              disabled={isFuture}
              onClick={() => setLogDate((d) => addDays(d, 1))}
            >
              <ChevronRightIcon width={18} height={18} />
            </button>
          </div>
          <button type="button" className="nutrition-photo-add" disabled={isFuture || saving} onClick={() => setPhotoSheetOpen(true)}>✦ Thêm bằng ảnh</button>
        </header>

        {error ? (
          <div className="nutrition-alert" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => void load()}>
              Thử lại
            </button>
          </div>
        ) : null}

        {loading && !daily ? (
          <div className="nutrition-loading">Đang tải dữ liệu…</div>
        ) : daily ? (
          <>
            <section className="nutrition-card summary-card">
              <CalorieRing
                consumed={toNumber(daily.consumedCalories)}
                goal={daily.goalCalories}
                progressPercent={daily.progressPercent}
              />
              <div className="summary-side">
                {daily.goalCalories != null ? (
                  <div className="summary-remaining">
                    <span className="summary-remaining-value">
                      {formatKcal(daily.remainingCalories)}
                    </span>
                    <span className="summary-remaining-label">
                      {toNumber(daily.remainingCalories) >= 0
                        ? 'kcal còn lại'
                        : 'kcal vượt mức'}
                    </span>
                  </div>
                ) : (
                  <p className="summary-nogoal">
                    Đặt mục tiêu calo trong hồ sơ để theo dõi tiến độ.
                  </p>
                )}
                <MacroBars daily={daily} />
              </div>
            </section>

            {mealsWithoutCalories > 0 && <p className="nutrition-incomplete-note" role="status">Có {mealsWithoutCalories} món chưa rõ calo. Tổng hôm nay chưa tính các món này; bạn có thể bấm Sửa ở từng bữa để bổ sung.</p>}

            {weekly ? (
              <section className="nutrition-card">
                <div className="card-head">
                  <h2 className="card-title">7 ngày gần đây</h2>
                  <span className="card-sub">
                    TB {formatKcal(weekly.averageCalories)} kcal/ngày
                  </span>
                </div>
                <WeeklyChart weekly={weekly} />
              </section>
            ) : null}

            <section className="meals">
              {MEAL_TYPES.map((meal) => {
                const logs = logsByType[meal.value]
                return (
                  <div className="meal-group" key={meal.value}>
                    <div className="meal-group-head">
                      <span className="meal-group-icon" aria-hidden="true">
                        <MealIcon mealType={meal.value} width={18} height={18} />
                      </span>
                      <span className="meal-group-title">{meal.label}</span>
                      <span className="meal-group-kcal">
                        {formatKcal(caloriesByType[meal.value])} kcal
                      </span>
                      <button
                        type="button"
                        className="meal-group-add"
                        aria-label={`Thêm ${meal.label.toLowerCase()}`}
                        disabled={isFuture || saving}
                        onClick={() => openAdd(meal.value)}
                      >
                        <PlusIcon width={18} height={18} />
                      </button>
                    </div>

                    {logs.length === 0 ? (
                      <p className="meal-empty">Chưa ghi món nào.</p>
                    ) : (
                      <ul className="meal-list">
                        {logs.map((log) => (
                          <li className="meal-item" key={log.id}>
                            <div className="meal-item-info">
                              <span className="meal-item-name">
                                {log.displayName}
                              </span>
                              <span className="meal-item-meta">
                                {toNumber(log.servings) !== 1
                                  ? `${formatGram(log.servings)} phần · `
                                  : ''}
                                {log.caloriesKcal != null
                                  ? `${formatKcal(log.caloriesKcal)} kcal`
                                  : 'Chưa rõ calo'}
                              </span>
                            </div>
                            <div className="meal-item-actions">
                              <button
                                type="button"
                                aria-label={`Sửa ${log.displayName}`}
                                disabled={saving}
                                onClick={() => openEdit(log)}
                              >
                                <PencilIcon width={16} height={16} />
                              </button>
                              <button
                                type="button"
                                className="danger"
                                aria-label={`Xoá ${log.displayName}`}
                                disabled={saving}
                                onClick={() => setConfirming(log)}
                              >
                                <TrashIcon width={16} height={16} />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}
            </section>
          </>
        ) : null}
      </div>


      {sheetOpen ? (
        <MealLogSheet
          editing={editing}
          defaultType={defaultType}
          isSaving={saving}
          onSubmit={(payload) => void submitMeal(payload)}
          onClose={() => {
            if (!saving) {
              setSheetOpen(false)
              setEditing(null)
            }
          }}
        />
      ) : null}

      {photoSheetOpen ? <MealPhotoSheet defaultType={defaultType} logDate={logDate} isSaving={saving} onClose={() => setPhotoSheetOpen(false)} onSubmit={(payload) => void submitMeal(payload)} /> : null}

      {confirming ? (
        <ConfirmDialog
          options={{
            title: 'Xoá bữa ăn?',
            message: `Bạn có chắc muốn xoá "${confirming.displayName}" khỏi nhật ký?`,
            confirmLabel: 'Xoá',
            cancelLabel: 'Giữ lại',
            tone: 'danger',
          }}
          isBusy={saving}
          onConfirm={() => void removeMeal(confirming)}
          onCancel={() => {
            if (!saving) setConfirming(null)
          }}
        />
      ) : null}

      {saving ? <SavingOverlay /> : null}
    </AppPage>
  )
}
