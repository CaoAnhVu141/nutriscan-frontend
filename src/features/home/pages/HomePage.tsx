
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ingredientApi } from '@/features/pantry/api/pantryApi'
import { getLowStockItems } from '@/features/pantry/utils/lowStock'
import { useAuth } from '@/shared/auth/authContextValue'
import { AppPage } from '@/shared/components/AppPage'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import {
  BellIcon,
  CameraIcon,
  ChevronRightIcon,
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
  { name: 'Protein', tone: 'green' },
  { name: 'Carbs', tone: 'blue' },
  { name: 'Fat', tone: 'amber' },
]

// Dữ liệu minh họa, chờ API gợi ý món ăn.
const suggestions = [
  {
    title: 'Canh bí đỏ thịt bằm',
    details: '320 kcal · 25 phút',
    note: 'Món ăn minh họa',
    tone: 'green',
    icon: 'M3 14h18M5 14a7 7 0 0 1 14 0M6 17h12m-10 3h8M12 5V3',
  },
  {
    title: 'Ức gà áp chảo sốt tiêu',
    details: '410 kcal · 20 phút · 38 g protein',
    note: 'Món ăn minh họa',
    tone: 'amber',
    icon: 'M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Zm12 1h2a2 2 0 0 1 0 4h-2M6 6V4m4 2V3m4 3V4',
  },
  {
    title: 'Mì xào rau củ chay',
    details: '290 kcal · 15 phút · dưới 30.000 đ',
    note: 'Món ăn minh họa',
    tone: 'blue',
    icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM4 10h16m-8-6v16',
  },
]

const numberFormat = new Intl.NumberFormat('vi-VN')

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
}

function HomeNutrition({
  dailyCalorieGoal,
  suggestedDailyCalorie,
}: HomeNutritionProps) {
  const hasGoal = validCalorie(dailyCalorieGoal)
  const hasSuggestion = validCalorie(suggestedDailyCalorie)

  const goalText = hasGoal
    ? numberFormat.format(dailyCalorieGoal)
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
          </svg>

          <div className="home-calories-value">
            <strong>--</strong>
            <span>/ {goalText} kcal</span>
          </div>
        </div>

        <ul className="home-macros">
          {macros.map(({ name, tone }) => (
            <li
              key={name}
              className={`home-tone-${tone}`}
            >
              <div className="home-macro-label">
                <span>{name}</span>
                <span>-- / -- g</span>
              </div>

              <progress
                value={0}
                max={100}
                aria-hidden="true"
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="home-nutrition-status">
        <p>Chưa có dữ liệu tiêu thụ hôm nay.</p>

        {hasGoal && (
          <p>
            Mục tiêu của bạn:{' '}
            <strong>
              {numberFormat.format(dailyCalorieGoal)} kcal/ngày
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

function HomeSuggestions() {
  return (
    <section
      className="home-suggestions"
      aria-labelledby="home-suggestions-title"
    >
      <h2 id="home-suggestions-title">
        Gợi ý cho bạn
      </h2>

      <p className="home-suggestions-summary">
        Món ăn tham khảo · Chưa kết nối API gợi ý
      </p>

      <ul className="home-suggestion-list">
        {suggestions.map(
          ({ title, details, note, tone, icon }) => (
            <li
              key={title}
              className={`home-suggestion-card home-tone-${tone}`}
            >
              <div
                className="home-suggestion-icon"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={icon} />
                </svg>
              </div>

              <div>
                <h3>{title}</h3>
                <p>{details}</p>
                <span className="home-suggestion-note">
                  {note}
                </span>
              </div>
            </li>
          ),
        )}
      </ul>
    </section>
  )
}

export function HomePage() {
  const { user } = useAuth()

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
          />

          <HomeSuggestions />
        </div>
      </div>

    </AppPage>
  )
}
