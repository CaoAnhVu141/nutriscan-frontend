
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ingredientApi } from '@/features/pantry/api/pantryApi'
import { fetchDailyNutrition } from '@/features/nutrition/api/nutritionApi'
import type { DailyNutrition, Decimalish } from '@/features/nutrition/types/nutrition'
import { recipeApi } from '@/features/recipes/api/recipeApi'
import type { CatalogRecipe, SavedRecipe } from '@/features/recipes/types/recipe'
import { getLowStockItems } from '@/features/pantry/utils/lowStock'
import { useAuth } from '@/shared/auth/authContextValue'
import { AppPage } from '@/shared/components/AppPage'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import {
  BellIcon,
  CameraIcon,
  ChevronRightIcon,
  RecipeIcon,
} from '@/shared/components/Icons'
import './HomePage.css'

function displayName(fullName: string | null, email: string): string {
  const source = fullName?.trim()
  if (!source) return email.split('@')[0]

  const words = source.split(/\s+/)
  return words.length > 2 ? words.slice(-2).join(' ') : source
}

function initialsOf(fullName: string | null, email: string): string {
  const source = fullName?.trim()
  if (!source) return email.slice(0, 2).toUpperCase()

  const words = source.split(/\s+/)
  const letters =
    words.length === 1
      ? words[0].slice(0, 2)
      : words.at(-2)![0] + words.at(-1)![0]

  return letters.toUpperCase()
}

function greetingFor(hour: number): string {
  if (hour < 11) return 'Chào buổi sáng,'
  if (hour < 14) return 'Chào buổi trưa,'
  if (hour < 18) return 'Chào buổi chiều,'
  return 'Chào buổi tối,'
}

const macros = [
  { name: 'Protein', key: 'proteinG', tone: 'green' },
  { name: 'Carbs', key: 'carbsG', tone: 'blue' },
  { name: 'Fat', key: 'fatG', tone: 'amber' },
] as const

const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })

function formatAmount(value: Decimalish | null | undefined): string {
  if (value == null || !Number.isFinite(Number(value))) return '--'
  return numberFormat.format(Number(value))
}

function localDate() {
  const now = new Date()
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
}

type HomeResult<T> = { key: string; data: T | null; error: boolean }
type HomeRecipes = { saved: SavedRecipe[]; catalog: CatalogRecipe[] }

function validCalorie(value: number | null | undefined): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0
  )
}

interface HomeNutritionProps {
  dailyCalorieGoal: number | null
  suggestedDailyCalorie: number | null
  daily: DailyNutrition | null
  loading: boolean
  error: boolean
}

function HomeNutrition({
  dailyCalorieGoal,
  suggestedDailyCalorie,
  daily, loading, error,
}: HomeNutritionProps) {
  const goal = daily?.goalCalories ?? dailyCalorieGoal
  const hasGoal = validCalorie(goal)
  const consumed = Number(daily?.consumedCalories ?? 0)
  const progress = hasGoal && Number.isFinite(consumed) ? Math.max(0, Math.min(100, consumed / goal * 100)) : 0
  const hasSuggestion = validCalorie(suggestedDailyCalorie)

  const goalText = hasGoal
    ? numberFormat.format(goal)
    : '--'

  const date = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
  }).format(new Date())

  return (
    <section
      className="home-nutrition"
      aria-labelledby="home-nutrition-title"
    >
      <div className="home-section-heading">
        <h2 id="home-nutrition-title">
          Dinh dưỡng hôm nay
        </h2>
        <span>{date}</span>
      </div>

      <div className="home-nutrition-content">
        <div className="home-calories">
          <svg
            className="home-calories-ring"
            viewBox="0 0 80 80"
            aria-hidden="true"
          >
            <circle
              className="home-calories-track"
              cx="40"
              cy="40"
              r="34"
            />
            {daily && hasGoal && <circle className="home-calories-progress" cx="40" cy="40" r="34" pathLength="100" strokeDasharray={String(progress) + ' 100'} transform="rotate(-90 40 40)" />}
          </svg>

          <div className="home-calories-value">
            <strong>{formatAmount(daily?.consumedCalories)}</strong>
            <span>{hasGoal ? '/ ' + goalText + ' kcal' : 'kcal đã ghi'}</span>
          </div>
        </div>

        <ul className="home-macros">
          {macros.map(({ name, key, tone }) => (
            <li
              key={name}
              className={`home-tone-${tone}`}
            >
              <div className="home-macro-label">
                <span>{name}</span>
                <span>{formatAmount(daily?.[key])} g</span>
              </div>

            </li>
          ))}
        </ul>
      </div>

      <div className="home-nutrition-status">
        {loading ? <p role="status">Đang tải dinh dưỡng…</p>
          : error ? <p role="alert">Không tải được dinh dưỡng. Vui lòng tải lại trang.</p>
          : <p>{daily?.logs.length ? 'Đã ghi ' + daily.logs.length + ' món hôm nay.' : 'Chưa ghi bữa ăn nào hôm nay.'}</p>}
        {daily?.logs.some(log => log.caloriesKcal == null || log.proteinG == null || log.carbsG == null || log.fatG == null) && <p>Một số món chưa có đủ thông tin dinh dưỡng.</p>}
        <p><Link to="/nutrition">Xem nhật ký dinh dưỡng →</Link></p>

        {hasGoal && (
          <p>
            Mục tiêu của bạn:{' '}
            <strong>
              {numberFormat.format(goal)} kcal/ngày
            </strong>
          </p>
        )}

        {hasSuggestion && (
          <p>
            Calo gợi ý từ hồ sơ:{' '}
            <strong>
              {numberFormat.format(suggestedDailyCalorie)} kcal/ngày
            </strong>
          </p>
        )}

        <Link to="/profile">
          {hasGoal
            ? 'Điều chỉnh mục tiêu calo'
            : 'Thiết lập mục tiêu calo'}
        </Link>
      </div>
    </section>
  )
}

function HomeSuggestionArtwork({ imageUrl, title }: { imageUrl?: string | null; title: string }) {
  const [failed, setFailed] = useState(false)
  if (imageUrl && !failed) {
    return <img className="home-suggestion-image" src={imageUrl} alt={`Ảnh món ${title}`} loading="lazy" onError={() => setFailed(true)} />
  }
  return <span className="home-suggestion-icon" aria-hidden="true"><RecipeIcon width={25} height={25} /></span>
}

function HomeSuggestions({ recipes, catalog, loading, error }: { recipes: SavedRecipe[]; catalog: CatalogRecipe[]; loading: boolean; error: boolean }) {
  const cards = recipes.length ? recipes.map(recipe => ({
    key: 'saved-' + recipe.id, href: `/recipes?recipeId=${recipe.id}`, title: recipe.title, servings: recipe.servings,
    minutes: (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0),
    imageUrl: recipe.imageUrl,
    detail: recipe.caloriesPerServing == null ? 'Chưa có số liệu dinh dưỡng' : 'Ước tính ' + formatAmount(recipe.caloriesPerServing) + ' kcal/phần',
  })) : catalog.map(recipe => ({
    key: 'catalog-' + recipe.id, href: '/recipes', title: recipe.name, servings: recipe.servings,
    minutes: recipe.minutes, imageUrl: recipe.imageUrl ?? null, detail: 'Công thức tham khảo',
  }))
  return (
    <section className="home-suggestions" aria-labelledby="home-suggestions-title">
      <h2 id="home-suggestions-title">Gợi ý cho bạn</h2>
      {loading ? <p className="home-suggestions-summary" role="status">Đang tải công thức…</p>
        : error ? <p className="home-suggestions-summary" role="alert">Không tải được công thức. Vui lòng thử lại.</p>
        : <p className="home-suggestions-summary">{recipes.length ? 'Công thức đã lưu' : catalog.length ? 'Chưa có món đã lưu · Khám phá công thức trong thư viện' : 'Chưa có công thức đã lưu. Hãy thử tạo món từ tủ nguyên liệu!'}</p>}
      <ul className="home-suggestion-list">
        {cards.map(recipe => (
          <li key={recipe.key} className="home-suggestion-card home-tone-green">
            <Link className="home-suggestion-link" to={recipe.href} aria-label={`Mở công thức ${recipe.title}`} />
            <HomeSuggestionArtwork imageUrl={recipe.imageUrl} title={recipe.title} />
            <div>
              <h3>{recipe.title}</h3>
              <p>{recipe.minutes > 0 ? recipe.minutes + ' phút · ' : ''}{recipe.servings} phần</p>
              <span className="home-suggestion-note">{recipe.detail}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className="home-nutrition-status">
      </div>
    </section>
  )
}

export function HomePage() {
  const { user } = useAuth()
  const [nutritionResult, setNutritionResult] = useState<HomeResult<DailyNutrition> | null>(null)
  const [recipeResult, setRecipeResult] = useState<HomeResult<HomeRecipes> | null>(null)
  const today = localDate()
  const homeKey = user ? user.email + ':' + today : ''

  useEffect(() => {
    if (!homeKey) return
    let active = true
    fetchDailyNutrition(today)
      .then(data => { if (active) setNutritionResult({ key: homeKey, data, error: false }) })
      .catch(() => { if (active) setNutritionResult({ key: homeKey, data: null, error: true }) })
    recipeApi.listRecent()
      .then(async saved => ({ saved, catalog: saved.length ? [] : await recipeApi.catalog().then(items => items.slice(0, 3)).catch(() => []) }))
      .then(data => { if (active) setRecipeResult({ key: homeKey, data, error: false }) })
      .catch(() => { if (active) setRecipeResult({ key: homeKey, data: null, error: true }) })
    return () => { active = false }
  }, [homeKey, today])

  const [showNotifications, setShowNotifications] =
    useState(false)
  const [lowStockCount, setLowStockCount] = useState<number | null>(null)
  const [lowStockLoading, setLowStockLoading] = useState(true)

  const [failedAvatarUrl, setFailedAvatarUrl] =
    useState<string | null>(null)

  usePageTitle('Trang chủ')

  useEffect(() => {
    if (!user) return
    let active = true
    ingredientApi.list()
      .then((items) => { if (active) setLowStockCount(getLowStockItems(items).length) })
      .catch(() => { if (active) setLowStockCount(null) })
      .finally(() => { if (active) setLowStockLoading(false) })
    return () => { active = false }
  }, [user])

  if (!user) return null

  const fullName = user.fullName
  const email = user.email
  const avatarUrl = user.avatarUrl

  const name = displayName(fullName, email)
  const greeting = greetingFor(new Date().getHours())

  const dailyCalorieGoal =
    user.profile?.dailyCalorieGoal ?? null

  const suggestedDailyCalorie =
    user.profile?.suggestedDailyCalorie ?? null

  return (
    <AppPage>
      <div className="home-page">
        <header className="home-topbar">
          <Link
            to="/profile"
            className="home-avatar"
            aria-label={`Hồ sơ của ${name}`}
          >
            {avatarUrl &&
            failedAvatarUrl !== avatarUrl ? (
              <img
                className="home-avatar-image"
                src={avatarUrl}
                alt=""
                onError={() =>
                  setFailedAvatarUrl(avatarUrl)
                }
              />
            ) : (
              <span aria-hidden="true">
                {initialsOf(fullName, email)}
              </span>
            )}
          </Link>

          <div className="home-greeting-block">
            <p className="home-greeting">
              {greeting}
            </p>

            <p className="home-name">{name}</p>
          </div>

          <button
            type="button"
            className="home-bell"
            aria-label={lowStockCount ? `Thông báo: ${lowStockCount} nguyên liệu gần hết` : 'Thông báo'}
            aria-expanded={showNotifications}
            aria-controls="home-notifications"
            onClick={() =>
              setShowNotifications((previous) => !previous)
            }
          >
            <BellIcon
              className="icon"
              width={20}
              height={20}
            />
            {Boolean(lowStockCount) && <span className="home-bell-dot" aria-hidden="true" />}
          </button>
        </header>

        <section
          id="home-notifications"
          className="home-notifications"
          hidden={!showNotifications}
          aria-label="Thông báo"
        >
          <h3>Thông báo</h3>
          {lowStockLoading ? <p>Đang kiểm tra tủ đồ…</p>
            : lowStockCount === null ? <p>Chưa tải được dữ liệu tủ đồ.</p>
            : lowStockCount > 0 ? <><p>{lowStockCount} nguyên liệu gần hết. Kiểm tra lượng còn và thêm vào danh sách mua.</p><Link to="/pantry">Xem trong Tủ đồ →</Link></>
              : <p>Chưa có nguyên liệu nào gần hết.</p>}
        </section>

        <Link to="/scan" className="scan-cta">
          <span
            className="scan-cta-icon"
            aria-hidden="true"
          >
            <CameraIcon
              className="icon"
              width={24}
              height={24}
            />
          </span>

          <span className="scan-cta-text">
            <span className="scan-cta-title">
              Chụp nguyên liệu
            </span>

            <span className="scan-cta-subtitle">
              AI nhận diện rồi gợi ý món ngay
            </span>
          </span>

          <ChevronRightIcon
            className="icon scan-cta-chevron"
            width={20}
            height={20}
            aria-hidden="true"
          />
        </Link>

        <div className="home-body">
          <HomeNutrition
            dailyCalorieGoal={dailyCalorieGoal}
            suggestedDailyCalorie={suggestedDailyCalorie}
            daily={nutritionResult?.key === homeKey ? nutritionResult.data : null}
            loading={nutritionResult?.key !== homeKey}
            error={nutritionResult?.key === homeKey && nutritionResult.error}
          />

          <HomeSuggestions recipes={recipeResult?.key === homeKey ? recipeResult.data?.saved ?? [] : []} catalog={recipeResult?.key === homeKey ? recipeResult.data?.catalog ?? [] : []} loading={recipeResult?.key !== homeKey} error={recipeResult?.key === homeKey && recipeResult.error} />
        </div>
      </div>

    </AppPage>
  )
}
