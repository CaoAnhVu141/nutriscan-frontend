import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ingredientApi } from '@/features/pantry/api/pantryApi'
import type { Ingredient } from '@/features/pantry/types/pantry'
import { AppPage } from '@/shared/components/AppPage'
import { ArrowLeftIcon, CloseIcon, PantryIcon, RecipeIcon } from '@/shared/components/Icons'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import { RECIPES, type Recipe, type RecipeCategory } from '../data/recipes'
import './RecipesPage.css'

type Filter = 'all' | 'available' | RecipeCategory

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'available', label: 'Có thể nấu' },
  { value: 'quick', label: 'Dưới 20 phút' },
  { value: 'vegetarian', label: 'Món chay' },
  { value: 'protein', label: 'Món có đạm' },
]

function normalize(value: string) {
  return value.trim().toLocaleLowerCase('vi-VN')
}

function missingIngredients(recipe: Recipe, pantry: Set<string>) {
  return recipe.ingredients.filter((ingredient) => !pantry.has(normalize(ingredient)))
}

export function RecipesPage() {
  usePageTitle('Công thức')
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [pantryLoading, setPantryLoading] = useState(true)
  const [pantryError, setPantryError] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState<Recipe | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const detailRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let active = true
    ingredientApi.list()
      .then((items) => { if (active) setIngredients(items) })
      .catch(() => { if (active) setPantryError(true) })
      .finally(() => { if (active) setPantryLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!selected) return
    const opener = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null)
      if (event.key !== 'Tab') return
      const controls = detailRef.current?.querySelectorAll<HTMLElement>('button, a[href]')
      if (!controls?.length) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      opener?.focus()
    }
  }, [selected])

  const pantryNames = useMemo(
    () => new Set(ingredients.map((item) => normalize(item.name))),
    [ingredients],
  )

  const recipes = useMemo(() => {
    const search = normalize(query)
    return RECIPES.filter((recipe) => {
      const matchesSearch = !search || normalize(recipe.name).includes(search) ||
        recipe.ingredients.some((ingredient) => normalize(ingredient).includes(search))
      if (!matchesSearch) return false
      if (filter === 'all') return true
      if (filter === 'available') {
        return !pantryLoading && !pantryError && missingIngredients(recipe, pantryNames).length === 0
      }
      if (filter === 'quick') return recipe.minutes <= 20
      return recipe.category.includes(filter)
    }).sort((a, b) => {
      if (pantryLoading || pantryError) return 0
      return missingIngredients(a, pantryNames).length - missingIngredients(b, pantryNames).length
    })
  }, [filter, pantryError, pantryLoading, pantryNames, query])

  const readyCount = pantryLoading || pantryError ? null : RECIPES.filter(
    (recipe) => missingIngredients(recipe, pantryNames).length === 0,
  ).length

  return (
    <AppPage>
      <div className="recipes-page">
        <header className="recipes-header">
          <span className="recipes-eyebrow">GÓC BẾP NUTRISCAN</span>
          <h1>Hôm nay nấu gì?</h1>
          <p>Chọn một món ngon vừa với thời gian và nguyên liệu của bạn.</p>
        </header>

        <section className="recipes-pantry-card" aria-labelledby="recipes-pantry-title">
          <span className="recipes-pantry-icon"><PantryIcon width={26} height={26} aria-hidden="true" /></span>
          <div>
            <h2 id="recipes-pantry-title">Nấu từ tủ đồ của bạn</h2>
            <p>{pantryLoading ? 'Đang kiểm tra nguyên liệu…' : pantryError
              ? 'Chưa kết nối được với tủ đồ.'
              : readyCount === 0 ? 'Chưa đủ nguyên liệu cho món mẫu nào.'
                : `${readyCount} món mẫu có đủ nguyên liệu trong tủ.`}</p>
            <Link to="/pantry">Xem tủ đồ <span aria-hidden="true">→</span></Link>
          </div>
        </section>

        <div className="recipes-search">
          <label htmlFor="recipe-search">Tìm món hoặc nguyên liệu</label>
          <div className="recipes-search-field">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
            <input id="recipe-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ví dụ: trứng, bí đỏ…" />
          </div>
        </div>

        <div className="recipes-filters" role="group" aria-label="Lọc công thức">
          {FILTERS.map((item) => (
            <button key={item.value} type="button" aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)} disabled={item.value === 'available' && (pantryLoading || pantryError)}>
              {item.label}
            </button>
          ))}
        </div>

        <section className="recipes-list" aria-labelledby="recipes-list-title">
          <div className="recipes-section-heading">
            <div><span>KHÁM PHÁ</span><h2 id="recipes-list-title">Món cho hôm nay</h2></div>
            <small>{recipes.length} món</small>
          </div>
          {recipes.length === 0 ? (
            <div className="recipes-empty">
              <RecipeIcon width={30} height={30} aria-hidden="true" />
              <h3>Chưa tìm thấy món phù hợp</h3>
              <p>Thử tên nguyên liệu khác hoặc chọn lại bộ lọc.</p>
              <button type="button" onClick={() => { setQuery(''); setFilter('all') }}>Xem tất cả món</button>
            </div>
          ) : recipes.map((recipe) => {
            const missing = missingIngredients(recipe, pantryNames)
            return (
              <button className="recipe-card" data-tone={recipe.tone} key={recipe.id} type="button" onClick={() => setSelected(recipe)}>
                <span className="recipe-card-art" aria-hidden="true"><RecipeIcon width={36} height={36} /></span>
                <span className="recipe-card-copy">
                  <span className="recipe-card-meta">{recipe.minutes} phút · {recipe.servings} khẩu phần</span>
                  <strong>{recipe.name}</strong>
                  <span>{recipe.description}</span>
                  {!pantryLoading && !pantryError && <span className="recipe-match">{missing.length === 0 ? 'Đủ nguyên liệu' : `Thiếu ${missing.length} nguyên liệu`}</span>}
                </span>
                <span className="recipe-card-arrow" aria-hidden="true">→</span>
              </button>
            )
          })}
          <p className="recipes-disclaimer">Công thức minh họa để tham khảo; thời gian và nguyên liệu có thể thay đổi khi nấu.</p>
        </section>
      </div>

      {selected && <div className="recipe-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}>
        <section ref={detailRef} className="recipe-detail" role="dialog" aria-modal="true" aria-labelledby="recipe-detail-title">
          <div className="recipe-detail-top"><button ref={closeRef} type="button" onClick={() => setSelected(null)} aria-label="Đóng chi tiết món"><ArrowLeftIcon width={22} height={22}/></button><span>CÔNG THỨC THAM KHẢO</span><button type="button" onClick={() => setSelected(null)} aria-label="Đóng"><CloseIcon width={20} height={20}/></button></div>
          <div className="recipe-detail-hero" data-tone={selected.tone}><RecipeIcon width={64} height={64} aria-hidden="true" /></div>
          <div className="recipe-detail-body">
            <h2 id="recipe-detail-title">{selected.name}</h2>
            <p>{selected.description}</p>
            <div className="recipe-detail-stats"><span>{selected.minutes} phút</span><span>{selected.servings} khẩu phần</span></div>
            <h3>Nguyên liệu</h3>
            <ul className="recipe-ingredients">{selected.ingredients.map((ingredient) => <li key={ingredient}><span>{ingredient}</span>{!pantryLoading && !pantryError && <small>{pantryNames.has(normalize(ingredient)) ? 'Có trong tủ' : 'Cần chuẩn bị'}</small>}</li>)}</ul>
            <h3>Cách làm</h3>
            <ol className="recipe-steps">{selected.steps.map((step) => <li key={step}>{step}</li>)}</ol>
            <Link className="recipe-detail-pantry" to="/pantry" onClick={() => setSelected(null)}>Kiểm tra tủ đồ <span aria-hidden="true">→</span></Link>
          </div>
        </section>
      </div>}
    </AppPage>
  )
}
