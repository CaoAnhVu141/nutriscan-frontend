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
    words.length === 1 ? words[0].slice(0, 2) : words.at(-2)![0] + words.at(-1)![0]
  return letters.toUpperCase()
}

function greetingFor(hour: number): string {
  if (hour < 11) return 'Chào buổi sáng,'
  if (hour < 14) return 'Chào buổi trưa,'
  if (hour < 18) return 'Chào buổi chiều,'
  return 'Chào buổi tối,'
}

export function HomePage() {
  const { user } = useAuth()

  useEffect(() => {
    document.title = 'Trang chủ | NutriScan'
  }, [])

  if (!user) return null

  const name = displayName(user.fullName, user.email)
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
            <span aria-hidden="true">{initialsOf(user.fullName, user.email)}</span>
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
            <BellIcon className="icon" width={20} height={20} />
          </button>
        </header>

        <Link to="/scan" className="scan-cta">
          <span className="scan-cta-icon" aria-hidden="true">
            <CameraIcon className="icon" width={24} height={24} />
          </span>
          <span className="scan-cta-text">
            <span className="scan-cta-title">Chụp nguyên liệu</span>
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

        <section className="home-body" aria-label="Nội dung">
          <p className="home-placeholder">
            Dinh dưỡng hôm nay &amp; Gợi ý cho bạn — làm ở bước sau
          </p>
        </section>
      </div>

      <BottomNav />
    </main>
  )
}
