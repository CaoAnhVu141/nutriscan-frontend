import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ingredientApi } from '@/features/pantry/api/pantryApi'
import type { Ingredient } from '@/features/pantry/types/pantry'
import { AppPage } from '@/shared/components/AppPage'
import { ArrowLeftIcon, CloseIcon, PantryIcon, RecipeIcon } from '@/shared/components/Icons'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import { recipeApi } from '../api/recipeApi'
import { RecipeShoppingList } from '../components/RecipeShoppingList'
import { RecipeMealLog } from '../components/RecipeMealLog'
import { RecipeCookPanel } from '../components/RecipeCookPanel'
import { RecipeServingsControl } from '../components/RecipeServingsControl'
import { RecipeIngredientPicker } from '../components/RecipeIngredientPicker'
import { RecipeCookingMode } from '../components/RecipeCookingMode'
import { RecipeFeedbackPanel } from '../components/RecipeFeedbackPanel'
import { PostCookMealPrompt } from '../components/PostCookMealPrompt'
import { shoppingItemApi } from '@/features/pantry/api/pantryApi'
import type { RecipeComparison, RecipeShoppingList as RecipeShoppingListData } from '../api/recipeApi'
import type { CatalogRecipe, RecipeCategory, RecipeSuggestion, SavedRecipe } from '../types/recipe'
import {
  formatQuantity,
  ingredientAvailabilityLabel,
  suggestionLabel,
  suggestionTone,
} from '../utils/availability'
import './RecipesPage.css'

type Filter = 'all' | 'available' | RecipeCategory

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'available', label: 'Có tên trong tủ' },
  { value: 'quick', label: 'Dưới 20 phút' },
  { value: 'vegetarian', label: 'Món chay' },
  { value: 'protein', label: 'Món có đạm' },
]

function normalize(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN')
}

const RECIPE_IMAGES = [
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=82',
  'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=82',
]

function recipeImageUrl(id: number | string, title: string, imageUrl?: string | null) {
  if (imageUrl) return imageUrl
  const seed = `${id}-${title}`.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  return RECIPE_IMAGES[seed % RECIPE_IMAGES.length]
}

function missingIngredients(recipe: CatalogRecipe, pantry: Set<string>) {
  return recipe.ingredients.filter((ingredient) => !pantry.has(normalize(ingredient)))
}

export function RecipesPage() {
  const [searchParams] = useSearchParams()
  usePageTitle('Công thức')
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [pantryLoading, setPantryLoading] = useState(true)
  const [pantryError, setPantryError] = useState(false)
  const [catalog, setCatalog] = useState<CatalogRecipe[]>([])
  const [saved, setSaved] = useState<SavedRecipe[]>([])
  const [generatedSuggestions, setGeneratedSuggestions] = useState<RecipeSuggestion[]>([])
  const [naturalSearch, setNaturalSearch] = useState('')
  const [selectedPantryNames, setSelectedPantryNames] = useState<string[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogError, setCatalogError] = useState('')
  const [savedLoading, setSavedLoading] = useState(true)
  const [savedError, setSavedError] = useState('')
  const [actionError, setActionError] = useState('')
  const [generating, setGenerating] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [tab, setTab] = useState<'catalog' | 'saved'>('catalog')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState<{ kind: 'catalog'; recipe: CatalogRecipe } | { kind: 'saved'; recipe: SavedRecipe } | null>(null)
  const [detailLoading, setDetailLoading] = useState<number | null>(null)
  const [detailError, setDetailError] = useState<{ id: number; message: string } | null>(null)
  const [cookFeedback, setCookFeedback] = useState<number | null>(null)
  const [servingsPreview, setServingsPreview] = useState<SavedRecipe | null>(null)
  const [servingsRefreshing, setServingsRefreshing] = useState(false)
  const [cookBusy, setCookBusy] = useState(false)
  const [cookingOpen, setCookingOpen] = useState(false)
  const [cookReviewSignal, setCookReviewSignal] = useState(0)
  const [postCookRecipe, setPostCookRecipe] = useState<SavedRecipe | null>(null)
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedRecipeIds, setSelectedRecipeIds] = useState<number[]>([])
  const [shoppingList, setShoppingList] = useState<RecipeShoppingListData | null>(null)
  const [shoppingLoading, setShoppingLoading] = useState(false)
  const [comparison, setComparison] = useState<RecipeComparison | null>(null)
  const closePostCookPrompt = useCallback(() => setPostCookRecipe(null), [])
  const closeRef = useRef<HTMLButtonElement>(null)
  const detailRef = useRef<HTMLElement>(null)
  const autoOpenedRecipeId = useRef<number | null>(null)

  useEffect(() => {
    let active = true
    ingredientApi.list()
      .then((items) => { if (active) setIngredients(items) })
      .catch(() => { if (active) setPantryError(true) })
      .finally(() => { if (active) setPantryLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const recipeId = Number(searchParams.get('recipeId'))
    if (!recipeId || savedLoading || autoOpenedRecipeId.current === recipeId) return
    const recipe = saved.find((item) => item.id === recipeId) ?? generatedSuggestions.find((item) => item.recipe.id === recipeId)?.recipe
    if (recipe) {
      autoOpenedRecipeId.current = recipeId
      void openSavedRecipe(recipe)
    }
  }, [searchParams, savedLoading, saved, generatedSuggestions])

  useEffect(() => {
    let active = true
    recipeApi.catalog().then((items) => { if (active) setCatalog(items) })
      .catch((error: Error) => { if (active) setCatalogError(error.message) })
      .finally(() => { if (active) setCatalogLoading(false) })
    recipeApi.listSaved().then((items) => { if (active) setSaved(items) })
      .catch((error: Error) => { if (active) setSavedError(error.message) })
      .finally(() => { if (active) setSavedLoading(false) })
    return () => { active = false }
  }, [])

  async function generateRecipes() {
    if (selectedPantryIds.length === 0) {
      setActionError('Hãy chọn ít nhất một nguyên liệu trong tủ để gợi ý món.')
      return
    }
    setActionError('')
    setGenerating(true)
    try {
      const suggestions = (await recipeApi.generate(selectedPantryIds)).map((item) => ({
        ...item,
        recipe: {
          ...item.recipe,
          ingredientAvailability: item.recipe.ingredientAvailability ?? item.ingredientAvailability,
          canCook: item.recipe.canCook ?? item.canCook,
        },
      }))
      if (suggestions.length === 0) {
        setActionError('Chưa tìm được món phù hợp. Hãy thêm nguyên liệu vào tủ đồ rồi thử lại.')
        return
      }
      setGeneratedSuggestions((current) => {
        const newIds = new Set(suggestions.map((item) => item.recipe.id))
        return [...suggestions, ...current.filter((item) => !newIds.has(item.recipe.id))]
      })
      setPickerOpen(false)
      setTab('saved')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Không thể tạo gợi ý. Vui lòng thử lại.')
    } finally {
      setGenerating(false)
    }
  }

  async function searchNaturally() {
    const intent = query.trim()
    if (!intent) return
    setActionError(''); setGenerating(true)
    try {
      const suggestions = (await recipeApi.generate(selectedPantryIds.length > 0 ? selectedPantryIds : undefined, 2, intent)).map((item) => ({
        ...item,
        recipe: { ...item.recipe, ingredientAvailability: item.recipe.ingredientAvailability ?? item.ingredientAvailability, canCook: item.recipe.canCook ?? item.canCook },
      }))
      if (suggestions.length === 0) {
        setActionError('AI chưa tìm được món phù hợp với mô tả này. Thử đổi yêu cầu rồi tìm lại nhé.')
        return
      }
      setGeneratedSuggestions((current) => [...suggestions, ...current.filter((item) => !suggestions.some((next) => next.recipe.id === item.recipe.id))])
      setNaturalSearch(intent)
      setTab('saved')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Không thể tìm món bằng AI. Vui lòng thử lại.')
    } finally { setGenerating(false) }
  }

  async function openSavedRecipe(recipe: SavedRecipe) {
    setCookingOpen(false)
    setSelected({ kind: 'saved', recipe })
    setServingsPreview(null)
    setServingsRefreshing(false)
    setCookFeedback(null)
    setDetailLoading(recipe.id)
    setDetailError(null)
    try {
      const current = await recipeApi.get(recipe.id)
      setSaved((items) => items.map((item) => item.id === current.id ? current : item))
      setGeneratedSuggestions((items) => items.map((item) => item.recipe.id === current.id
        ? { ...item, recipe: current, ingredientAvailability: current.ingredientAvailability, canCook: current.canCook }
        : item))
      setSelected((value) => value?.kind === 'saved' && value.recipe.id === current.id
        ? { kind: 'saved', recipe: current }
        : value)
    } catch (error) {
      setDetailError({
        id: recipe.id,
        message: error instanceof Error ? error.message : 'Không thể kiểm tra số lượng trong tủ.',
      })
    } finally {
      setDetailLoading((current) => current === recipe.id ? null : current)
    }
  }

  async function toggleFavorite(recipe: SavedRecipe) {
    setActionError('')
    setBusyId(recipe.id)
    try {
      const updated = await recipeApi.toggleFavorite(recipe.id)
      setSaved((items) => items.map((item) => item.id === updated.id ? updated : item))
      setGeneratedSuggestions((items) => items.map((item) => item.recipe.id === updated.id ? { ...item, recipe: updated } : item))
      setSelected((current) => current?.kind === 'saved' && current.recipe.id === updated.id ? { kind: 'saved', recipe: updated } : current)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Không thể cập nhật món yêu thích.')
    } finally { setBusyId(null) }
  }

  async function removeRecipe(recipe: SavedRecipe) {
    if (!window.confirm(`Xóa công thức “${recipe.title}”?`)) return
    setActionError('')
    setBusyId(recipe.id)
    try {
      await recipeApi.remove(recipe.id)
      setSaved((items) => items.filter((item) => item.id !== recipe.id))
      setGeneratedSuggestions((items) => items.filter((item) => item.recipe.id !== recipe.id))
      setSelected(null)
      setServingsPreview(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Không thể xóa công thức.')
    } finally { setBusyId(null) }
  }

  function handleCooked(updated: SavedRecipe) {
    const scaledServings = servingsPreview?.id === updated.id ? servingsPreview.servings : null
    setSaved((items) => items.map((item) => item.id === updated.id ? updated : item))
    setGeneratedSuggestions((items) => items.map((item) => item.recipe.id === updated.id
      ? { ...item, recipe: updated, ingredientAvailability: updated.ingredientAvailability, canCook: updated.canCook }
      : item))
    setSelected((current) => current?.kind === 'saved' && current.recipe.id === updated.id
      ? { kind: 'saved', recipe: updated }
      : current)
    setCookFeedback(updated.id)
    setPostCookRecipe(updated)
    void ingredientApi.list().then((items) => { setIngredients(items); setPantryError(false) }).catch(() => setPantryError(true))
    if (scaledServings != null && scaledServings !== updated.servings) {
      setServingsRefreshing(true)
      void recipeApi.previewServings(updated.id, scaledServings)
        .then(setServingsPreview)
        .catch(() => setServingsPreview(null))
        .finally(() => setServingsRefreshing(false))
    } else {
      setServingsPreview(null)
    }
  }

  async function applyServings(recipe: SavedRecipe, servings: number) {
    if (servings === recipe.servings) {
      setServingsPreview(null)
    } else {
      setServingsPreview(await recipeApi.previewServings(recipe.id, servings))
    }
    setDetailError(null)
  }

  const selectedId = selected?.recipe.id
  const selectedKind = selected?.kind

  useEffect(() => {
    if (selectedId == null) return
    const opener = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (!detailRef.current?.contains(event.target as Node)) return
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
  }, [selectedId, selectedKind])

  const pantryGroups = useMemo(
    () => {
      const now = new Date()
      const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
      ].join('-')
      const groups = new Map<string, { key: string; name: string; ids: number[]; amounts: Map<string, number> }>()
      for (const item of ingredients) {
        if (item.expiryDate.slice(0, 10) < today || Number(item.quantity) <= 0) continue
        const key = normalize(item.name)
        const group = groups.get(key) ?? { key, name: item.name.trim(), ids: [], amounts: new Map<string, number>() }
        group.ids.push(item.id)
        group.amounts.set(item.unit, (group.amounts.get(item.unit) ?? 0) + Number(item.quantity))
        groups.set(key, group)
      }
      return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi-VN'))
    },
    [ingredients],
  )
  const pantryNames = useMemo(() => new Set(pantryGroups.map((group) => group.key)), [pantryGroups])
  const selectedGroupCount = selectedPantryNames.filter((name) => pantryNames.has(name)).length
  const selectedPantryIds = pantryGroups
    .filter((group) => selectedPantryNames.includes(group.key))
    .flatMap((group) => group.ids)

  const recipes = useMemo(() => {
    const search = normalize(query)
    return catalog.filter((recipe) => {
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
  }, [catalog, filter, pantryError, pantryLoading, pantryNames, query])

  const generatedById = useMemo(
    () => new Map(generatedSuggestions.map((item) => [item.recipe.id, item])),
    [generatedSuggestions],
  )
  const nutritionContext = generatedSuggestions[0]?.nutritionContext
  const savedRecipes = [
    ...generatedSuggestions.map((item) => item.recipe),
    ...saved.filter((item) => !generatedById.has(item.id)),
  ]
  const visibleSaved = savedRecipes.filter((recipe) => {
    const search = normalize(query)
    const isCurrentNaturalResult = search !== '' && search === normalize(naturalSearch) && generatedById.has(recipe.id)
    if (isCurrentNaturalResult) return true
    return !search || normalize(recipe.title).includes(search) || recipe.ingredients.some((item) => normalize(item.name).includes(search))
  })
  async function buildShoppingList() {
    if (!selectedRecipeIds.length || shoppingLoading) return
    setShoppingLoading(true); setActionError('')
    try { setShoppingList(await recipeApi.shoppingList(selectedRecipeIds)) }
    catch (error) { setActionError(error instanceof Error ? error.message : 'Không lập được danh sách mua.') }
    finally { setShoppingLoading(false) }
  }
  async function addShoppingList() {
    if (!shoppingList?.items.length || shoppingLoading) return
    setShoppingLoading(true)
    try { for (const item of shoppingList.items) if (item.quantity != null && item.unit) await shoppingItemApi.create({ name: item.name, quantity: Number(item.quantity), unit: item.unit, status: 'pending' }); setActionError(''); setShoppingList(null); setSelectionMode(false); setSelectedRecipeIds([]) }
    catch (error) { setActionError(error instanceof Error ? error.message : 'Không thêm được danh sách mua.') }
    finally { setShoppingLoading(false) }
  }
  async function compareSelected() {
    if (selectedRecipeIds.length !== 2 || shoppingLoading) return
    setShoppingLoading(true); setActionError('')
    try { setComparison(await recipeApi.compare(selectedRecipeIds)) }
    catch (error) { setActionError(error instanceof Error ? error.message : 'Không so sánh được hai món.') }
    finally { setShoppingLoading(false) }
  }
  const viewedSavedRecipe = selected?.kind === 'saved'
    ? servingsPreview?.id === selected.recipe.id ? servingsPreview : selected.recipe
    : null
  return (
    <AppPage>
      <div className="recipes-page">
        <header className="recipes-header">
          <span className="recipes-eyebrow">GÓC BẾP NUTRISCAN</span>
          <h1>Hôm nay nấu gì?</h1>
        </header>

        <Link to="/meal-plan" className="recipes-meal-plan-link">
          <span><strong>Lên thực đơn 3–7 ngày</strong><small>Gợi ý món theo tủ đồ, thời gian và ngân sách của bạn</small></span>
          <span aria-hidden="true">→</span>
        </Link>

        <section className="recipes-pantry-card" aria-labelledby="recipes-pantry-title">
          <div className="recipes-pantry-top">
            <span className="recipes-pantry-icon"><PantryIcon width={26} height={26} aria-hidden="true" /></span>
            <div>
              <h2 id="recipes-pantry-title">Nấu từ tủ đồ của bạn</h2>
              <p>{pantryLoading ? 'Đang kiểm tra nguyên liệu…' : pantryError
                ? 'Chưa kết nối được với tủ đồ.'
                : pantryNames.size === 0 ? 'Thêm nguyên liệu còn hạn để nhận gợi ý phù hợp.'
                  : ''}</p>
            </div>
          </div>
          <div className="recipes-pantry-actions">
          <button className="recipes-generate" type="button" disabled={pantryLoading || pantryError || pantryGroups.length === 0} onClick={() => { setActionError(''); setPickerOpen(true) }}>
            {selectedGroupCount > 0 ? `Gợi ý với ${selectedGroupCount} nguyên liệu` : 'Chọn nguyên liệu'}
            <span aria-hidden="true">→</span>
          </button>
          <Link to="/pantry" className="recipes-pantry-link">Xem tủ đồ <span aria-hidden="true">→</span></Link>
          </div>
        </section>

        {actionError && !pickerOpen && <p className="recipes-feedback" role="alert">{actionError}</p>}
        {tab === 'saved' && generatedSuggestions.length > 0 && (
          <p className="recipes-generated-status" role="status" aria-atomic="true">
            Trong phiên này có {generatedSuggestions.length} món được gợi ý · {generatedSuggestions.filter((item) => item.recipe.canCook).length} món đủ lượng để nấu.
            <span> Trạng thái có thể đổi khi tủ đồ thay đổi; mở món để kiểm tra lại.</span>
          </p>
        )}
        {tab === 'saved' && nutritionContext && <div className="recipes-nutrition-context"><strong>✦ Mục tiêu dinh dưỡng hôm nay</strong><span>{nutritionContext.remainingCalories != null ? `Còn khoảng ${Math.round(Number(nutritionContext.remainingCalories)).toLocaleString('vi-VN')} kcal` : 'Chưa đặt mục tiêu calo trong hồ sơ'}</span><small>Đã dùng {Math.round(Number(nutritionContext.fatConsumedG))}g chất béo · {Math.round(Number(nutritionContext.proteinConsumedG))}g protein. AI sẽ cân bằng bữa tiếp theo theo nhật ký hôm nay.</small></div>}

        <div className="recipes-tabs" role="group" aria-label="Loại công thức">
          <button type="button" aria-pressed={tab === 'catalog'} onClick={() => setTab('catalog')}>Khám phá</button>
          <button type="button" aria-pressed={tab === 'saved'} onClick={() => setTab('saved')}>Món đã lưu ({savedRecipes.length})</button>
        </div>
        {tab === 'saved' && <div className="recipe-selection-toolbar"><button type="button" onClick={() => { setSelectionMode((value) => !value); setSelectedRecipeIds([]); setShoppingList(null); setComparison(null) }}>{selectionMode ? 'Đóng chọn món' : 'Chọn nhiều món'}</button>{selectionMode && <><span>{selectedRecipeIds.length} món</span><button type="button" disabled={selectedRecipeIds.length !== 2 || shoppingLoading} onClick={() => void compareSelected()}>{shoppingLoading ? 'Đang tính…' : 'So sánh 2 món'}</button><button type="button" disabled={!selectedRecipeIds.length || shoppingLoading} onClick={() => void buildShoppingList()}>{shoppingLoading ? 'Đang tính…' : 'Lập danh sách mua'}</button></>}</div>}
        {comparison && <section className="recipe-comparison"><strong>So sánh hai phương án</strong><div className="recipe-comparison-grid">{comparison.items.map((item) => <article key={item.recipeId}><h3>{item.title}</h3><p><span>Thời gian</span><b>{item.minutes ?? '—'} phút</b></p><p><span>Chi phí</span><b>{item.estimatedCost == null ? 'Chưa rõ' : `${Math.round(Number(item.estimatedCost)).toLocaleString('vi-VN')}đ`}</b></p><p><span>Nguyên liệu có</span><b>{item.availableCount}/{item.totalIngredientCount}</b></p><p><span>Còn thiếu</span><b>{item.missingCount}</b></p><p><span>Sắp hết hạn dùng được</span><b>{item.expiringCount}</b></p></article>)}</div><p className="recipe-comparison-conclusion">{comparison.conclusion}</p></section>}
        {shoppingList && <section className="recipe-shopping-preview"><strong>Danh sách cần mua cho {shoppingList.recipeCount} món</strong>{shoppingList.items.length ? <><ul>{shoppingList.items.map((item) => <li key={`${item.name}-${item.unit}`}><span>{item.name}<small>{item.recipeTitles.join(' · ')}</small></span><b>{item.quantity == null ? 'Kiểm tra lượng' : `${item.quantity} ${item.unit ?? ''}`}</b></li>)}</ul><button type="button" disabled={shoppingLoading} onClick={() => void addShoppingList()}>Thêm toàn bộ vào Cần mua</button></> : <p>Tủ đồ đã đủ nguyên liệu cho các món đã chọn.</p>}</section>}

        <div className="recipes-search">
          <label htmlFor="recipe-search">Tìm món theo nhu cầu</label>
          <div className="recipes-search-field">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
            <input id="recipe-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ví dụ: món nóng, ít dầu, ăn tối nhẹ bụng…" />
          </div>
          <div className="recipes-natural-hints" aria-label="Gợi ý tìm kiếm"><button type="button" onClick={() => setQuery('món nóng, ít dầu, ăn tối nhẹ bụng')}>Ít dầu · nhẹ bụng</button><button type="button" onClick={() => setQuery('món nhanh dưới 15 phút')}>Nấu nhanh 15 phút</button></div>
          <button className="recipes-natural-search" type="button" disabled={!query.trim() || generating || pantryLoading} onClick={() => void searchNaturally()}>{generating ? 'AI đang tìm món…' : '✦ Tìm bằng AI'}</button>
        </div>

        {tab === 'catalog' && <div className="recipes-filters" role="group" aria-label="Lọc công thức">
          {FILTERS.map((item) => (
            <button key={item.value} type="button" aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)} disabled={item.value === 'available' && (pantryLoading || pantryError)}>
              {item.label}
            </button>
          ))}
        </div>}

        <section className="recipes-list" aria-labelledby="recipes-list-title">
          <div className="recipes-section-heading">
            <div><span>{tab === 'catalog' ? 'KHÁM PHÁ' : 'TỦ CÔNG THỨC'}</span><h2 id="recipes-list-title">{tab === 'catalog' ? 'Món cho hôm nay' : 'Món của bạn'}</h2></div>
            <small>{tab === 'catalog' ? recipes.length : visibleSaved.length} món</small>
          </div>
          {tab === 'catalog' && (catalogLoading ? <p className="recipes-state" role="status">Đang tải công thức…</p> : catalogError ? <div className="recipes-empty"><h3>Không tải được công thức</h3><p>{catalogError}</p><button type="button" onClick={() => { setCatalogLoading(true); setCatalogError(''); recipeApi.catalog().then(setCatalog).catch((error: Error) => setCatalogError(error.message)).finally(() => setCatalogLoading(false)) }}>Thử lại</button></div> : recipes.length === 0 ? (
            <div className="recipes-empty">
              <RecipeIcon width={30} height={30} aria-hidden="true" />
              <h3>Chưa tìm thấy món phù hợp</h3>
              <p>Thử tên nguyên liệu khác hoặc chọn lại bộ lọc.</p>
              <button type="button" onClick={() => { setQuery(''); setFilter('all') }}>Xem tất cả món</button>
            </div>
          ) : recipes.map((recipe) => {
            const missing = missingIngredients(recipe, pantryNames)
            return (
              <button className="recipe-card" data-tone={recipe.tone} key={recipe.id} type="button" onClick={() => setSelected({ kind: 'catalog', recipe })}>
                <span className="recipe-card-art"><img src={recipeImageUrl(recipe.id, recipe.name)} alt={`Ảnh món ${recipe.name}`} /></span>
                <span className="recipe-card-copy">
                  <span className="recipe-card-meta">{recipe.minutes} phút · {recipe.servings} khẩu phần</span>
                  <strong>{recipe.name}</strong>
                  <span>{recipe.description}</span>
                  {!pantryLoading && !pantryError && <span className="recipe-match" data-status="unknown">{missing.length === 0 ? 'Khớp tên · chưa xét lượng' : `Chưa có tên ${missing.length} nguyên liệu`}</span>}
                </span>
                <span className="recipe-card-arrow" aria-hidden="true">→</span>
              </button>
            )
          }))}
          {tab === 'saved' && savedError && generatedSuggestions.length > 0 && <p className="recipes-state">Chưa tải được món cũ: {savedError}</p>}
          {tab === 'saved' && (savedLoading && generatedSuggestions.length === 0 ? <p className="recipes-state" role="status">Đang tải món đã lưu…</p> : savedError && generatedSuggestions.length === 0 ? <div className="recipes-empty"><h3>Không tải được món đã lưu</h3><p>{savedError}</p><button type="button" onClick={() => { setSavedLoading(true); setSavedError(''); recipeApi.listSaved().then(setSaved).catch((error: Error) => setSavedError(error.message)).finally(() => setSavedLoading(false)) }}>Thử lại</button></div> : visibleSaved.length === 0 ? <div className="recipes-empty"><RecipeIcon width={30} height={30} aria-hidden="true" /><h3>Chưa có món phù hợp</h3><p>{query ? 'Thử tìm tên món hoặc nguyên liệu khác.' : 'Dùng nút gợi ý để tạo món từ nguyên liệu trong tủ.'}</p></div> : visibleSaved.map((recipe) => {
            return (
            <button className={`recipe-card${selectedRecipeIds.includes(recipe.id) ? ' is-selected' : ''}`} key={recipe.id} type="button" onClick={() => selectionMode ? setSelectedRecipeIds((current) => current.includes(recipe.id) ? current.filter((id) => id !== recipe.id) : [...current, recipe.id]) : openSavedRecipe(recipe)}>
              <span className="recipe-card-art"><img src={recipeImageUrl(recipe.id, recipe.title, recipe.imageUrl)} alt={`Ảnh món ${recipe.title}`} /></span>
              <span className="recipe-card-copy"><span className="recipe-card-meta">{(recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0)} phút · {recipe.servings} khẩu phần{recipe.isFavorite ? ' · ♥ Yêu thích' : ''}</span><strong>{recipe.title}</strong><span>{recipe.description}</span>{generatedById.get(recipe.id)?.explanation ? <span className="recipe-reason"><b>Vì sao hợp với bạn?</b> {generatedById.get(recipe.id)?.explanation}</span> : null}{generatedById.get(recipe.id)?.expiringIngredientsUsed?.length ? <span className="recipe-expiring">Dùng trước: {generatedById.get(recipe.id)?.expiringIngredientsUsed?.join(', ')}</span> : null}<span className="recipe-match" data-status={suggestionTone(recipe)}>{suggestionLabel(recipe)}</span></span>
              <span className="recipe-card-arrow" aria-hidden="true">→</span>
            </button>
          )}))}
          {tab === 'catalog' && !catalogLoading && !catalogError && <p className="recipes-disclaimer">Công thức tham khảo; thời gian và nguyên liệu có thể thay đổi khi nấu.</p>}
        </section>
      </div>

      {pickerOpen && <RecipeIngredientPicker
        groups={pantryGroups}
        selectedNames={selectedPantryNames}
        busy={generating}
        error={actionError}
        onSelectionChange={setSelectedPantryNames}
        onGenerate={generateRecipes}
        onClose={() => { setPickerOpen(false); setActionError('') }}
      />}

      {selected && <div className="recipe-detail-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}>
        <section ref={detailRef} className="recipe-detail" role="dialog" aria-modal="true" aria-labelledby="recipe-detail-title">
          <div className="recipe-detail-top"><button ref={closeRef} type="button" onClick={() => setSelected(null)} aria-label="Đóng chi tiết món"><ArrowLeftIcon width={22} height={22}/></button><span>{selected.kind === 'catalog' ? 'CÔNG THỨC THAM KHẢO' : 'MÓN CỦA BẠN'}</span><button type="button" onClick={() => setSelected(null)} aria-label="Đóng"><CloseIcon width={20} height={20}/></button></div>
          <div className="recipe-detail-hero" data-tone={selected.kind === 'catalog' ? selected.recipe.tone : 'sage'}><img src={recipeImageUrl(selected.recipe.id, selected.kind === 'catalog' ? selected.recipe.name : selected.recipe.title, selected.kind === 'saved' ? selected.recipe.imageUrl : undefined)} alt={`Ảnh món ${selected.kind === 'catalog' ? selected.recipe.name : selected.recipe.title}`} /></div>
          <div className="recipe-detail-body">
            <h2 id="recipe-detail-title">{selected.kind === 'catalog' ? selected.recipe.name : selected.recipe.title}</h2>
            <p>{selected.recipe.description}</p>
            {selected.kind === 'saved' && generatedById.get(selected.recipe.id)?.explanation && <div className="recipe-detail-reason"><strong>Vì sao món này được gợi ý?</strong><p>{generatedById.get(selected.recipe.id)?.explanation}</p></div>}
            <div className="recipe-detail-stats"><span>{selected.kind === 'catalog' ? selected.recipe.minutes : (selected.recipe.prepMinutes ?? 0) + (selected.recipe.cookMinutes ?? 0)} phút</span><span>{viewedSavedRecipe?.servings ?? selected.recipe.servings} khẩu phần</span></div>
            {selected.kind === 'catalog' && <p className="recipe-servings-note">Món tham khảo chưa có định lượng nguyên liệu nên chưa thể tính lại khẩu phần.</p>}
            {selected.kind === 'saved' && <RecipeServingsControl
              key={selected.recipe.id}
              originalServings={selected.recipe.servings}
              shownServings={viewedSavedRecipe?.servings ?? selected.recipe.servings}
              disabled={detailLoading === selected.recipe.id || servingsRefreshing || cookBusy}
              onApply={(servings) => applyServings(selected.recipe, servings)}
            />}
            {selected.kind === 'saved' && (
              <p className="recipe-detail-availability" data-status={detailLoading === selected.recipe.id || servingsRefreshing || detailError?.id === selected.recipe.id ? 'unknown' : suggestionTone(viewedSavedRecipe ?? selected.recipe)} role="status">
                {detailLoading === selected.recipe.id || servingsRefreshing ? 'Đang kiểm tra số lượng trong tủ…' : detailError?.id === selected.recipe.id ? `Không kiểm tra được lượng hiện tại: ${detailError.message}` : suggestionLabel(viewedSavedRecipe ?? selected.recipe)}
              </p>
            )}
            <h3>Nguyên liệu</h3>
            <ul className="recipe-ingredients">
              {selected.kind === 'catalog' ? selected.recipe.ingredients.map((ingredient) => (
                <li key={ingredient}>
                  <span>{ingredient}</span>
                  {!pantryLoading && !pantryError && <small data-status="unknown">{pantryNames.has(normalize(ingredient)) ? 'Có tên trong tủ' : 'Chưa có trong tủ'}</small>}
                </li>
              )) : detailLoading !== selected.recipe.id && !servingsRefreshing && detailError?.id !== selected.recipe.id && (viewedSavedRecipe ?? selected.recipe).ingredientAvailability?.length ? (viewedSavedRecipe ?? selected.recipe).ingredientAvailability?.map((ingredient, index) => (
                <li key={`${ingredient.name}-${index}`}>
                  <span>{[formatQuantity(ingredient.requiredQuantity), ingredient.unit, ingredient.name].filter(Boolean).join(' ')}</span>
                  <small data-status={ingredient.status}>{ingredientAvailabilityLabel(ingredient)}</small>
                </li>
              )) : (viewedSavedRecipe ?? selected.recipe).ingredients.map((ingredient) => (
                <li key={ingredient.id}>
                  <span>{[formatQuantity(ingredient.quantity), ingredient.unit, ingredient.name].filter((part) => part != null && part !== '').join(' ')}</span>
                  <small data-status="unknown">{detailLoading === selected.recipe.id || servingsRefreshing ? 'Đang kiểm tra…' : 'Chưa kiểm tra lượng hiện tại'}</small>
                </li>
              ))}
            </ul>
            {((selected.kind === 'catalog' && !pantryLoading && !pantryError) ||
              (selected.kind === 'saved' && detailLoading !== selected.recipe.id && !servingsRefreshing && detailError?.id !== selected.recipe.id)) && (
              <RecipeShoppingList
                key={`${selected.kind}-${selected.recipe.id}`}
                ingredients={selected.kind === 'catalog'
                  ? missingIngredients(selected.recipe, pantryNames).map((name) => ({
                    name, status: 'missing' as const, requiredQuantity: null,
                    availableQuantity: null, missingQuantity: null, unit: null,
                  }))
                  : (viewedSavedRecipe ?? selected.recipe).ingredientAvailability ?? []}
              />
            )}
            {selected.kind === 'saved' && selected.recipe.steps.length > 0 && (
              <button className="recipe-cooking-open" type="button" disabled={detailLoading === selected.recipe.id || servingsRefreshing} onClick={() => setCookingOpen(true)}>
                <span><strong>Bắt đầu nấu từng bước</strong><small>Xem từng bước, định lượng và hẹn giờ</small></span>
                <span aria-hidden="true">→</span>
              </button>
            )}
            <h3>Cách làm</h3>
            <ol className="recipe-steps">{selected.kind === 'catalog' ? selected.recipe.steps.map((step) => <li key={step}>{step}</li>) : [...selected.recipe.steps].sort((a, b) => a.stepNumber - b.stepNumber).map((step) => <li key={step.id}>{step.instruction}</li>)}</ol>
            {selected.kind === 'saved' && <RecipeCookPanel key={`${selected.recipe.id}-${viewedSavedRecipe?.servings ?? selected.recipe.servings}`} recipe={viewedSavedRecipe ?? selected.recipe} disabled={servingsRefreshing || cookBusy} cooked={cookFeedback === selected.recipe.id} reviewSignal={cookReviewSignal} onReviewOpened={() => setCookReviewSignal(0)} onCooked={handleCooked} onBusyChange={setCookBusy} />}
            {selected.kind === 'saved' && cookFeedback === selected.recipe.id && <p className="recipe-cook-success" role="status">Đã trừ nguyên liệu khỏi tủ. Bạn có thể kiểm tra lại trong Tủ đồ.</p>}
            <RecipeMealLog key={`${selected.kind}-${selected.recipe.id}`} recipe={selected.recipe} />
            {selected.kind === 'saved' && <RecipeFeedbackPanel key={selected.recipe.id} recipeId={selected.recipe.id} />}
            {actionError && <p className="recipes-feedback" role="alert">{actionError}</p>}
            {selected.kind === 'saved' && <div className="recipe-detail-actions"><button type="button" disabled={busyId === selected.recipe.id || cookBusy} onClick={() => toggleFavorite(selected.recipe)}>{selected.recipe.isFavorite ? '♥ Đã yêu thích' : '♡ Yêu thích'}</button><button type="button" disabled={busyId === selected.recipe.id || cookBusy} onClick={() => removeRecipe(selected.recipe)}>Xóa công thức</button></div>}
            <Link className="recipe-detail-pantry" to="/pantry" onClick={() => setSelected(null)}>Kiểm tra tủ đồ <span aria-hidden="true">→</span></Link>
          </div>
        </section>
      </div>}
      {cookingOpen && selected?.kind === 'saved' && <RecipeCookingMode
        key={`${selected.recipe.id}-${viewedSavedRecipe?.servings ?? selected.recipe.servings}`}
        recipe={viewedSavedRecipe ?? selected.recipe}
        onClose={() => setCookingOpen(false)}
        onFinish={() => { setCookingOpen(false); setCookReviewSignal((current) => current + 1) }}
      />}
      {postCookRecipe && <PostCookMealPrompt recipe={postCookRecipe} onClose={closePostCookPrompt} />}
    </AppPage>
  )
}
