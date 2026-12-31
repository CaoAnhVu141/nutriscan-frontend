import type { ReactNode } from 'react'
import { BottomNav } from './BottomNav'
import { FoodChatWidget } from './FoodChatWidget'

/** Khung chung cho các trang trong ứng dụng, gồm vùng nội dung và điều hướng. */
export function AppPage({
  children,
  navigation = true,
}: {
  children: ReactNode
  navigation?: boolean
}) {
  return (
    <main className="app-shell">
      {children}
      {navigation && <BottomNav />}
      {navigation && <FoodChatWidget />}
    </main>
  )
}
