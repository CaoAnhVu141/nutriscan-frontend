import { NavLink } from 'react-router-dom'
import {
  HomeIcon,
  NutritionIcon,
  PantryIcon,
  RecipeIcon,
  ScanIcon,
} from '@/shared/components/Icons'
import './BottomNav.css'

const NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', Icon: HomeIcon, end: true },
  { to: '/recipes', label: 'Công thức', Icon: RecipeIcon, end: false },
  { to: '/scan', label: 'Quét', Icon: ScanIcon, end: false },
  { to: '/nutrition', label: 'Dinh dưỡng', Icon: NutritionIcon, end: false },
  { to: '/pantry', label: 'Tủ đồ', Icon: PantryIcon, end: false },
]

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Điều hướng chính">
      {NAV_ITEMS.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} className="bottom-nav-item">
          {({ isActive }) => (
            <>
              <Icon className="icon" width={22} height={22} aria-hidden="true" />
              <span className="bottom-nav-label">{label}</span>
              {isActive ? <span className="sr-only">(đang xem)</span> : null}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
