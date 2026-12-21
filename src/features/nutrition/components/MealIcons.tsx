import type { ReactNode, SVGProps } from 'react'
import type { MealType } from '@/features/nutrition/types/nutrition'

type IconProps = SVGProps<SVGSVGElement>

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  strokeWidth: 1.7,
} as const

const PATHS: Record<MealType, ReactNode> = {
  // Mặt trời mọc — bữa sáng
  breakfast: (
    <>
      <path d="M4 18h16" />
      <path d="M7 18a5 5 0 0 1 10 0" />
      <path d="M12 4v3M5 8l1.5 1.5M19 8l-1.5 1.5" />
    </>
  ),
  // Đĩa + dĩa nĩa — bữa trưa
  lunch: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  // Mặt trăng — bữa tối
  dinner: <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />,
  // Cốc / snack
  snack: (
    <>
      <path d="M6 9h9v4a4.5 4.5 0 0 1-9 0V9Z" />
      <path d="M15 10h1.5a2 2 0 0 1 0 4H15" />
      <path d="M8 6c0-1 .5-1.5 1-2M11 6c0-1 .5-1.5 1-2" />
    </>
  ),
}

export function MealIcon({
  mealType,
  ...props
}: IconProps & { mealType: MealType }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...base} {...props}>
      {PATHS[mealType]}
    </svg>
  )
}
