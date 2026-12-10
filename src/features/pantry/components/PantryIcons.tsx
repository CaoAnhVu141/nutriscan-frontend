import type { SVGProps } from 'react'
import type {
  IngredientCategory,
  KitchenToolType,
} from '@/features/pantry/types/pantry'

type IconProps = SVGProps<SVGSVGElement>

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  strokeWidth: 1.7,
} as const

function Svg({ children, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...base} {...props}>
      {children}
    </svg>
  )
}

const CATEGORY_PATHS: Record<IngredientCategory, React.ReactNode> = {
  vegetable: (
    <>
      <path d="M12 21c-4 0-7-3-7-7 0-3.5 3-6 7-6s7 2.5 7 6c0 4-3 7-7 7Z" />
      <path d="M12 8V4M12 4c2 0 3-1 3-1M12 4c-2 0-3-1-3-1" />
    </>
  ),
  fruit: (
    <>
      <path d="M12 8c3.5 0 6 2.6 6 6.4 0 3.4-2.4 6.6-6 6.6s-6-3.2-6-6.6C6 10.6 8.5 8 12 8Z" />
      <path d="M12 8V4.5M12 4.5c2.2 0 3.5-1.5 3.5-1.5" />
    </>
  ),
  meat: (
    <>
      <path d="M7.5 16.5a5.5 5.5 0 1 1 9-6.2c1.6 1 2.5 2.6 2.5 4.2 0 2.5-2.2 4.5-5 4.5-2.4 0-4.4-1.1-6.5-2.5Z" />
      <circle cx="15" cy="15" r="2" />
    </>
  ),
  seafood: (
    <>
      <path d="M3 12c3-4 6.5-5.5 10-5.5S19 9 21 12c-2 3-4.5 5.5-8 5.5S6 16 3 12Z" />
      <circle cx="9" cy="11.5" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  dairy: (
    <>
      <path d="M9 3h6v3l2 3v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9l2-3Z" />
      <path d="M7 12h10" />
    </>
  ),
  egg: <path d="M12 3c3.3 0 6 4.5 6 9a6 6 0 0 1-12 0c0-4.5 2.7-9 6-9Z" />,
  grain: (
    <>
      <path d="M12 21V8" />
      <path d="M12 8c0-3 2-5 5-5 0 3-2 5-5 5ZM12 13c0-3-2-5-5-5 0 3 2 5 5 5Z" />
    </>
  ),
  legume: (
    <>
      <path d="M7 17c-2-2-2-6 1-8.5S15 5 17.5 7.5 20 15 17 17.5 9 19 7 17Z" />
      <circle cx="10.5" cy="13.5" r="1.3" />
      <circle cx="14" cy="10.5" r="1.3" />
    </>
  ),
  nut: (
    <>
      <path d="M12 3c4 0 7 3.5 7 8s-3 10-7 10-7-5.5-7-10 3-8 7-8Z" />
      <path d="M12 5v14" />
    </>
  ),
  spice: (
    <>
      <path d="M8 9h8l-1 11H9L8 9Z" />
      <path d="M9.5 9V5.5h5V9" />
      <path d="M11 3.5h2" />
    </>
  ),
  beverage: (
    <>
      <path d="M8 4h8l-1 16H9L8 4Z" />
      <path d="M8.4 10h7.2" />
    </>
  ),
  other: (
    <>
      <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5Z" />
      <path d="M4 8.5 12 13l8-4.5M12 13v7" />
    </>
  ),
}

export function CategoryIcon({
  category,
  ...props
}: IconProps & { category: IngredientCategory }) {
  return <Svg {...props}>{CATEGORY_PATHS[category] ?? CATEGORY_PATHS.other}</Svg>
}

const TOOL_PATHS: Record<KitchenToolType, React.ReactNode> = {
  cooking: (
    <>
      <path d="M4 12h12a0 0 0 0 1 0 0v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3Z" />
      <path d="M16 13h2.5a2 2 0 0 0 0-4H17" />
    </>
  ),
  preparation: (
    <>
      <path d="M5 4v7a2 2 0 0 0 2 2h0v7" />
      <path d="M7 4v5M9 4v5" />
      <path d="M17 4c-1.5 2-2 4-2 6s.5 3 2 3 2-1 2-3-.5-4-2-6Zm0 9v7" />
    </>
  ),
  storage: (
    <>
      <rect x="5" y="4" width="14" height="16" rx="2" />
      <path d="M5 11h14M8.5 7.5v1M8.5 14v1" />
    </>
  ),
  measuring: (
    <>
      <path d="M6 7h12l-1.5 11a2 2 0 0 1-2 1.7H9.5a2 2 0 0 1-2-1.7L6 7Z" />
      <path d="M9 11h6M9.5 15h5" />
    </>
  ),
  electrical: (
    <>
      <rect x="5" y="4" width="14" height="16" rx="2" />
      <path d="M13 8l-3 4.5h4L11 17" />
    </>
  ),
  other: (
    <>
      <path d="M14.5 4.5a4 4 0 0 0-1 7.3L6 19.3 7.7 21l7.5-7.5a4 4 0 0 0 4.3-6.2l-2.6 2.6-2.1-2.1 2.6-2.6a4 4 0 0 0-2.9-.7Z" />
    </>
  ),
}

export function ToolIcon({
  toolType,
  ...props
}: IconProps & { toolType: KitchenToolType }) {
  return <Svg {...props}>{TOOL_PATHS[toolType] ?? TOOL_PATHS.other}</Svg>
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </Svg>
  )
}

export function AlertIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4.5 20.5 19h-17L12 4.5Z" />
      <path d="M12 10v4M12 16.5v.5" />
    </Svg>
  )
}

export function BoxIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5Z" />
      <path d="M4 8.5 12 13l8-4.5M12 13v7" />
    </Svg>
  )
}

export function PencilIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="M15 6l3 3" />
    </Svg>
  )
}

export function TrashIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" />
      <path d="M11 11v6M13 11v6" />
    </Svg>
  )
}
