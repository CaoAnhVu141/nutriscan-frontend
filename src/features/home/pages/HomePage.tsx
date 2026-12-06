import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/shared/auth/AuthContext'
import { BottomNav } from '@/shared/components/BottomNav'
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

// Dữ liệu mẫu để xem bố cục, chưa kết nối API.
const nutrition = {
  calories: 1420,
  goal: 2000,
  macros: [
    { name: 'Protein', current: 68, goal: 90, tone: 'green' },
    { name: 'Carbs', current: 160, goal: 230, tone: 'blue' },
    { name: 'Fat', current: 41, goal: 60, tone: 'amber' },
  ],
}

const suggestions = [
  {
    title: 'Canh bí đỏ thịt bằm',
    details: '320 kcal · 25 phút · 4 nguyên liệu có sẵn',
    note: 'Dùng hết bí đỏ sắp hỏng',
    tone: 'green',
    icon: 'M3 14h18M5 14a7 7 0 0 1 14 0M6 17h12m-10 3h8M12 5V3',
  },
  {
    title: 'Ức gà áp chảo sốt tiêu',
    details: '410 kcal · 20 phút · 38 g protein',
    note: 'Bổ sung protein còn thiếu hôm nay',
    tone: 'amber',
    icon: 'M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Zm12 1h2a2 2 0 0 1 0 4h-2M6 6V4m4 2V3m4 3V4',
  },
  {
    title: 'Mì xào rau củ chay',
    details: '290 kcal · 15 phút · dưới 30.000 đ',
    note: 'Hợp ngân sách của bạn',
    tone: 'blue',
    icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM4 10h16m-8-6v16',
  },
]

const numberFormat = new Intl.NumberFormat('vi-VN')

function HomeNutrition() {
  const progress = Math.min(
    (nutrition.calories / nutrition.goal) * 100,
    100,
  )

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
        <h2 id="home-nutrition-title">Dinh dưỡng hôm nay</h2>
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

            <circle
              className="home-calories-progress"
              cx="40"
              cy="40"
              r="34"
              pathLength={100}
              strokeDasharray={`${progress} 100`}
              transform="rotate(-90 40 40)"
            />
          </svg>

          <div className="home-calories-value">
            <strong>
              {numberFormat.format(nutrition.calories)}
            </strong>

            <span>
              / {numberFormat.format(nutrition.goal)} kcal
            </span>
          </div>
        </div>

        <ul className="home-macros">
          {nutrition.macros.map(({ name, current, goal, tone }) => (
            <li key={name} className={`home-tone-${tone}`}>
              <div className="home-macro-label">
                <span>{name}</span>
                <span>{current} / {goal} g</span>
              </div>

              <progress
                aria-label={name}
                value={Math.min(current, goal)}
                max={goal}
              />
            </li>
          ))}
        </ul>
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
      <h2 id="home-suggestions-title">Gợi ý cho bạn</h2>

      <p className="home-suggestions-summary">
        Từ nguyên liệu · lịch sử nấu · dinh dưỡng còn thiếu
      </p>

      <ul className="home-suggestion-list">
        {suggestions.map(({ title, details, note, tone, icon }) => (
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
        ))}
      </ul>
    </section>
  )
}

export function HomePage() {
  const { user } = useAuth()

  useEffect(() => {
    document.title = 'Trang chủ | NutriScan'
  }, [])

  if (!user) return null

  const fullName = user.fullName
  const email = user.email

  const name = displayName(fullName, email)
  const greeting = greetingFor(new Date().getHours())

  return (
    <main className="app-shell">
      <div className="home-page">
        <header className="home-topbar">
          <Link
            to="/profile"
            className="home-avatar"
            aria-label={`Hồ sơ của ${name}`}
          >
            <span aria-hidden="true">
              {initialsOf(fullName, email)}
            </span>
          </Link>

          <div className="home-greeting-block">
            <p className="home-greeting">{greeting}</p>
            <p className="home-name">{name}</p>
          </div>

          <button
            type="button"
            className="home-bell"
            aria-label="Thông báo"
          >
            <BellIcon
              className="icon"
              width={20}
              height={20}
            />
          </button>
        </header>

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
          <HomeNutrition />
          <HomeSuggestions />
        </div>
      </div>

      <BottomNav />
    </main>
  )
}