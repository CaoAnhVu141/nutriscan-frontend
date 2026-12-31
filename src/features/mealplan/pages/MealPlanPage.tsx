import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AppPage } from '@/shared/components/AppPage'
import { ArrowLeftIcon, RecipeIcon } from '@/shared/components/Icons'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import { MEAL_TYPES, MEAL_TYPE_LABEL } from '@/features/nutrition/constants/nutritionMeta'
import { fetchCurrentUser } from '@/features/user/api/userApi'
import { recipeApi } from '@/features/recipes/api/recipeApi'
import { shoppingItemApi } from '@/features/pantry/api/pantryApi'
import type { MealType } from '@/features/nutrition/types/nutrition'
import { mealPlanApi } from '../api/mealPlanApi'
import type { MealPlan, MealPlanRequest, PlannedMeal } from '../types/mealPlan'
import { PrepPlanSheet } from '../components/PrepPlanSheet'
import './MealPlanPage.css'

function todayLocal() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function maxStartDate() {
  const date = new Date()
  date.setDate(date.getDate() + 30)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function displayDate(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(new Date(`${value}T12:00:00`))
}

function money(value: string | number | null) {
  return value == null ? 'Chưa rõ' : `${Math.round(Number(value)).toLocaleString('vi-VN')}đ`
}

function amount(value: string | number | null) {
  return value == null ? 'Cần kiểm tra' : Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 3 })
}

function statusText(meal: PlannedMeal) {
  if (meal.availability === 'enough') return 'Đủ nguyên liệu'
  if (meal.availability === 'insufficient') return 'Cần mua thêm'
  return 'Cần kiểm tra lượng'
}

function sameText(a: string, b: string) {
  return a.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN') === b.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN')
}

export function MealPlanPage() {
  usePageTitle('Thực đơn')
  const [plan, setPlan] = useState<MealPlan | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [startDate, setStartDate] = useState(todayLocal)
  const [days, setDays] = useState(3)
  const [servings, setServings] = useState(2)
  const [mealTypes, setMealTypes] = useState<MealType[]>(['lunch', 'dinner'])
  const [maxMinutes, setMaxMinutes] = useState('45')
  const [budget, setBudget] = useState('')
  const [activeDay, setActiveDay] = useState(0)
  const [swapIndex, setSwapIndex] = useState<number | null>(null)
  const [candidateRecipes, setCandidateRecipes] = useState<{ id: number; title: string }[]>([])
  const [candidateLoading, setCandidateLoading] = useState(false)
  const [prepPlanOpen, setPrepPlanOpen] = useState(false)
  const [savedRecipeIds, setSavedRecipeIds] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    let active = true
    Promise.allSettled([mealPlanApi.latest(), fetchCurrentUser(), recipeApi.listSaved()]).then(([planResult, userResult, recipesResult]) => {
      if (!active) return
      if (recipesResult.status === 'fulfilled') {
        setSavedRecipeIds(new Set(recipesResult.value.filter((recipe) => recipe.isFavorite).map((recipe) => recipe.id)))
      }
      if (planResult.status === 'fulfilled') {
        setPlan(planResult.value)
        if (planResult.value) {
          setStartDate(planResult.value.startDate)
          setDays(planResult.value.days)
          setServings(planResult.value.servings)
          setMealTypes(planResult.value.mealTypes)
          setMaxMinutes(planResult.value.maxMinutes?.toString() ?? '')
          setBudget(planResult.value.budgetPerMeal?.toString() ?? '')
        } else setFormOpen(true)
      } else {
        setError(planResult.reason instanceof Error ? planResult.reason.message : 'Không tải được thực đơn.')
        setFormOpen(true)
      }
      if (planResult.status !== 'fulfilled' || !planResult.value) {
        if (userResult.status === 'fulfilled' && userResult.value.data?.profile?.budgetPerMeal != null) {
          setBudget(String(userResult.value.data.profile.budgetPerMeal))
        }
      }
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  const dates = useMemo(() => plan ? Array.from(new Set(plan.meals.map((meal) => meal.date))) : [], [plan])
  const selectedDate = dates[Math.min(activeDay, dates.length - 1)]
  const dayMeals = plan?.meals.map((meal, index) => ({ meal, index })).filter(({ meal }) => meal.date === selectedDate) ?? []
  const dayCalories = dayMeals.every(({ meal }) => meal.calories != null)
    ? dayMeals.reduce((sum, { meal }) => sum + Number(meal.calories), 0) : null
  const knownShopping = plan?.shopping.filter((item) => !item.needsReview && item.quantity != null && Number(item.quantity) > 0 && item.unit) ?? []

  function toggleMealType(value: MealType) {
    setMealTypes((current) => current.includes(value)
      ? current.length > 1 ? current.filter((item) => item !== value) : current
      : MEAL_TYPES.map((item) => item.value).filter((item) => current.includes(item) || item === value))
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const request: MealPlanRequest = {
      startDate, days, servings, mealTypes,
      maxMinutes: maxMinutes ? Number(maxMinutes) : null,
      budgetPerMeal: budget ? Number(budget) : null,
    }
    if (request.maxMinutes != null && (request.maxMinutes < 10 || request.maxMinutes > 240)) {
      setError('Thời gian nấu cần từ 10 đến 240 phút.')
      return
    }
    setBusy(true); setError(''); setNotice('')
    try {
      const result = await mealPlanApi.create(request)
      setPlan(result); setFormOpen(false); setActiveDay(0)
      setNotice('Đã tạo thực đơn. Nguyên liệu trong tủ chưa bị trừ.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tạo được thực đơn.') }
    finally { setBusy(false) }
  }

  async function regenerate() {
    if (!plan || busy) return
    setBusy(true); setError(''); setNotice('')
    try { setPlan(await mealPlanApi.regenerate(plan.id)); setNotice('Đã đổi các bữa chưa khóa.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tạo lại được thực đơn.') }
    finally { setBusy(false) }
  }

  async function updateMeal(index: number, change: { recipeId?: number; locked?: boolean }) {
    if (!plan || busy) return
    setBusy(true); setError(''); setNotice('')
    try { setPlan(await mealPlanApi.updateMeal(plan.id, index, change)); setSwapIndex(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không cập nhật được bữa ăn.') }
    finally { setBusy(false) }
  }

  async function openSwap(index: number) {
    if (!plan) return
    setSwapIndex(index); setCandidateLoading(true); setError('')
    try { setCandidateRecipes(await mealPlanApi.candidates(plan.id)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được món để thay thế.') }
    finally { setCandidateLoading(false) }
  }

  async function saveMealRecipe(meal: PlannedMeal) {
    if (meal.recipeId == null || busy || savedRecipeIds.has(meal.recipeId)) return
    setBusy(true); setError(''); setNotice('')
    try {
      const recipe = await recipeApi.get(meal.recipeId)
      if (!recipe.isFavorite) await recipeApi.toggleFavorite(recipe.id)
      setSavedRecipeIds((current) => new Set(current).add(recipe.id))
      setNotice(`Đã lưu “${meal.title}” vào Công thức → Món đã lưu.`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không lưu được món ăn.')
    } finally { setBusy(false) }
  }

  async function addShopping() {
    if (!plan || busy || knownShopping.length === 0) return
    setBusy(true); setError(''); setNotice('')
    try {
      const current = await shoppingItemApi.list()
      let changed = 0
      for (const need of knownShopping) {
        const required = Number(need.quantity)
        const existing = current.find((item) => item.status === 'pending' && sameText(item.name, need.name) && sameText(item.unit, need.unit ?? ''))
        if (existing && Number(existing.quantity) >= required) continue
        if (existing) {
          const updated = await shoppingItemApi.update(existing.id, { quantity: Math.round(required * 1000) / 1000 })
          current.splice(current.indexOf(existing), 1, updated)
        } else {
          current.push(await shoppingItemApi.create({ name: need.name, quantity: Math.round(required * 1000) / 1000, unit: need.unit!, status: 'pending' }))
        }
        changed += 1
      }
      setNotice(changed ? `Đã cập nhật ${changed} nguyên liệu trong Cần mua.` : 'Danh sách Cần mua đã đủ lượng cho thực đơn này.')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không thêm được danh sách cần mua.') }
    finally { setBusy(false) }
  }

  async function removePlan() {
    if (!plan || busy || !window.confirm('Xóa thực đơn này? Công thức và nguyên liệu vẫn được giữ.')) return
    setBusy(true); setError('')
    try { await mealPlanApi.remove(plan.id); setPlan(null); setFormOpen(true); setNotice('Đã xóa thực đơn.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không xóa được thực đơn.') }
    finally { setBusy(false) }
  }

  return <AppPage>
    <div className="meal-plan-page">
      <header className="meal-plan-header">
        <Link to="/recipes" className="meal-plan-back" aria-label="Về Công thức"><ArrowLeftIcon width={21} height={21} /></Link>
        <span className="meal-plan-eyebrow">GÓC BẾP NUTRISCAN</span>
        <h1>Thực đơn của bạn</h1>
        <p>Lên kế hoạch vài ngày tới, dùng nguyên liệu đang có và biết trước những món cần mua thêm.</p>
      </header>

      {loading && <p className="meal-plan-state" role="status">Đang tải thực đơn…</p>}
      {error && <p className="meal-plan-error" role="alert">{error}</p>}
      {notice && <p className="meal-plan-notice" role="status">{notice}</p>}

      {!loading && <>
        {plan && !formOpen && <div className="meal-plan-toolbar">
          <div><strong>{plan.days} ngày · {plan.mealTypes.length} bữa/ngày</strong><span>Từ {displayDate(plan.startDate)}</span></div>
          <div className="meal-plan-toolbar-actions"><button type="button" className="meal-plan-prep-button" disabled={busy} onClick={() => setPrepPlanOpen(true)}>✦ Lập kế hoạch sơ chế</button><button type="button" disabled={busy} onClick={() => { setFormOpen(true); setError('') }}>Tạo thực đơn khác</button></div>
        </div>}

        {formOpen && <form className="meal-plan-form" onSubmit={(event) => void create(event)}>
          <div className="meal-plan-form-heading"><span>THIẾT LẬP</span><h2>Chuẩn bị thực đơn</h2><p>Dùng sở thích và chế độ ăn trong Hồ sơ. Bạn có thể chỉnh thời gian, ngân sách cho kế hoạch này.</p></div>
          <fieldset className="meal-plan-days"><legend>Số ngày</legend><div>{[3, 4, 5, 6, 7].map((value) => <label key={value}><input type="radio" name="plan-days" checked={days === value} onChange={() => setDays(value)} disabled={busy} /><span>{value} ngày</span></label>)}</div></fieldset>
          <label className="meal-plan-field">Ngày bắt đầu<input type="date" value={startDate} min={todayLocal()} max={maxStartDate()} onChange={(event) => setStartDate(event.target.value)} disabled={busy} required /></label>
          <fieldset className="meal-plan-meals"><legend>Bữa muốn lên kế hoạch</legend><div>{MEAL_TYPES.map((item) => <label key={item.value}><input type="checkbox" checked={mealTypes.includes(item.value)} disabled={busy} onChange={() => toggleMealType(item.value)} /><span>{item.label}</span></label>)}</div></fieldset>
          <div className="meal-plan-form-grid"><label className="meal-plan-field">Khẩu phần / bữa<input type="number" inputMode="numeric" min="1" max="20" value={servings} onChange={(event) => setServings(Number(event.target.value))} disabled={busy} required /></label><label className="meal-plan-field">Tối đa phút / bữa<input type="number" inputMode="numeric" min="10" max="240" value={maxMinutes} onChange={(event) => setMaxMinutes(event.target.value)} disabled={busy} placeholder="Không giới hạn" /></label></div>
          <label className="meal-plan-field">Ngân sách mỗi người / bữa (đ)<input type="number" inputMode="numeric" min="0" step="1000" value={budget} onChange={(event) => setBudget(event.target.value)} disabled={busy} placeholder="Không giới hạn" /></label>
          <button className="meal-plan-primary" type="submit" disabled={busy}>{busy ? 'Đang lên thực đơn…' : 'Tạo thực đơn'}</button>
          {plan && <button className="meal-plan-text-button" type="button" disabled={busy} onClick={() => setFormOpen(false)}>Quay lại thực đơn hiện tại</button>}
        </form>}

        {plan && !formOpen && <>
          <div className="meal-plan-days-nav" role="group" aria-label="Chọn ngày trong thực đơn">{dates.map((date, index) => <button key={date} type="button" aria-pressed={activeDay === index} onClick={() => setActiveDay(index)}><span>Ngày {index + 1}</span><small>{displayDate(date)}</small></button>)}</div>
          <section className="meal-plan-day" aria-labelledby="meal-plan-day-title">
            <div className="meal-plan-section-heading"><div><span>KẾ HOẠCH THEO NGÀY</span><h2 id="meal-plan-day-title">{selectedDate ? displayDate(selectedDate) : 'Hôm nay'}</h2></div>{dayCalories != null && <small>~{Math.round(dayCalories).toLocaleString('vi-VN')} kcal</small>}</div>
            {dayMeals.map(({ meal, index }) => <article className="meal-plan-card" key={`${meal.date}-${meal.mealType}`}>
              <div className="meal-plan-card-top"><span>{MEAL_TYPE_LABEL[meal.mealType]}</span><span className="meal-plan-status" data-status={meal.availability}>{statusText(meal)}</span></div>
              <div className="meal-plan-card-main"><span className="meal-plan-card-icon" aria-hidden="true"><RecipeIcon width={25} height={25} /></span><div><h3>{meal.title}</h3><p>{meal.minutes != null ? `${meal.minutes} phút` : 'Chưa rõ thời gian'} · {meal.servings} phần · {money(meal.estimatedCost)}</p></div></div>
              {meal.ingredients.length > 0 && <details className="meal-plan-ingredients"><summary>Xem nguyên liệu cho bữa này</summary><ul>{meal.ingredients.map((item, partIndex) => <li key={`${item.name}-${partIndex}`}><span>{item.name}</span><small data-status={item.status}>{item.status === 'enough' ? 'Đủ' : item.status === 'unknown' ? 'Cần kiểm tra' : `Thiếu ${amount(item.missingQuantity)} ${item.unit ?? ''}`}</small></li>)}</ul></details>}
              <div className="meal-plan-card-actions"><button type="button" disabled={busy || meal.recipeId == null || (meal.recipeId != null && savedRecipeIds.has(meal.recipeId))} onClick={() => void saveMealRecipe(meal)}>{meal.recipeId != null && savedRecipeIds.has(meal.recipeId) ? 'Đã lưu' : 'Lưu món'}</button><button type="button" disabled={busy} onClick={() => void openSwap(index)}>Đổi món</button></div>
              {swapIndex === index && <div className="meal-plan-swap"><div><strong>Chọn món thay thế</strong><button type="button" onClick={() => setSwapIndex(null)} aria-label="Đóng danh sách món">×</button></div>{candidateLoading ? <p>Đang tải món…</p> : candidateRecipes.filter((item) => item.id !== meal.recipeId).length === 0 ? <p>Chưa có món khác phù hợp với thực đơn này.</p> : <div className="meal-plan-swap-options">{candidateRecipes.filter((item) => item.id !== meal.recipeId).map((item) => <button key={item.id} type="button" disabled={busy} onClick={() => void updateMeal(index, { recipeId: item.id })}>{item.title}</button>)}</div>}</div>}
            </article>)}
          </section>

          <section className="meal-plan-shopping" aria-labelledby="meal-plan-shopping-title"><div className="meal-plan-section-heading"><div><span>CHUẨN BỊ</span><h2 id="meal-plan-shopping-title">Cần mua thêm</h2></div><small>{plan.shopping.length} nguyên liệu</small></div>{plan.shopping.length ? <><ul>{plan.shopping.map((item, index) => <li key={`${item.name}-${item.unit}-${index}`}><span>{item.name}</span><strong>{item.needsReview ? 'Kiểm tra lượng' : `${amount(item.quantity)} ${item.unit ?? ''}`}</strong></li>)}</ul><button type="button" disabled={busy || knownShopping.length === 0} onClick={() => void addShopping()}>Thêm vào Cần mua</button><p>Nguyên liệu chưa rõ định lượng cần kiểm tra thủ công. Danh sách này không trừ nguyên liệu trong tủ.</p></> : <p>Không có nguyên liệu cần mua theo lượng hiện tại.</p>}</section>
          {plan.warnings.length > 0 && <div className="meal-plan-warnings">{plan.warnings.map((warning) => <p key={warning}>{warning}</p>)}</div>}
          <div className="meal-plan-bottom-actions"><button type="button" disabled={busy} onClick={() => void regenerate()}>Đổi các bữa chưa khóa</button><button type="button" disabled={busy} onClick={() => void removePlan()}>Xóa thực đơn</button></div>
        </>}
      </>}
    </div>
    {prepPlanOpen && plan && <PrepPlanSheet planId={plan.id} onClose={() => setPrepPlanOpen(false)} />}
  </AppPage>
}
