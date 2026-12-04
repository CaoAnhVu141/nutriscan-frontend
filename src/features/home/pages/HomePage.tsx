import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/shared/auth/AuthContext'
import { BottomNav } from '@/shared/components/BottomNav'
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

export function HomePage() {
  const { user } = useAuth()

  useEffect(() => {
    document.title = 'Trang chủ | NutriScan'
  }, [])

  if (!user) return null

  const name = displayName(user.fullName, user.email)

  return (
    <main className="app-shell">
      <div className="home-page">
        <header className="home-hero">
          <div className="home-hero-text">
            <p className="home-greeting">
              Chào {name}{' '}
              <span role="img" aria-label="vẫy tay">
                👋
              </span>
            </p>
            <h1 className="home-question">Hôm nay ăn gì?</h1>
          </div>

          <Link
            to="/profile"
            className="home-avatar"
            aria-label={`Hồ sơ của ${name}`}
          >
            <span aria-hidden="true">{initialsOf(user.fullName, user.email)}</span>
          </Link>
        </header>

        <section className="home-body" aria-label="Nội dung">
          <p className="home-placeholder">nội dung</p>
        </section>
      </div>

      <BottomNav />
    </main>
  )
}
