import { AppPage } from '@/shared/components/AppPage'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import './PlaceholderPage.css'

export function PlaceholderPage({ title }: { title: string }) {
  usePageTitle(title)

  return (
    <AppPage>
      <div className="placeholder-page">
        <h1 className="placeholder-title">{title}</h1>
        <p className="placeholder-text">Phần này sẽ làm ở bước sau.</p>
      </div>

    </AppPage>
  )
}
