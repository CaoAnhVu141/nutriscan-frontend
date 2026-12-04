import { useEffect } from 'react'
import { BottomNav } from '@/shared/components/BottomNav'
import './PlaceholderPage.css'

export function PlaceholderPage({ title }: { title: string }) {
  useEffect(() => {
    document.title = `${title} | NutriScan`
  }, [title])

  return (
    <main className="app-shell">
      <div className="placeholder-page">
        <h1 className="placeholder-title">{title}</h1>
        <p className="placeholder-text">Phần này sẽ làm ở bước sau.</p>
      </div>

      <BottomNav />
    </main>
  )
}
