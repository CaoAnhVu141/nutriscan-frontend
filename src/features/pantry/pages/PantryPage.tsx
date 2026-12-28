import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { AppPage } from '@/shared/components/AppPage'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import { INGREDIENT_CATEGORIES } from '@/features/pantry/constants/ingredientCategories'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import {
  ingredientApi,
  kitchenToolApi,
  pantrySummaryApi,
  shoppingItemApi,
} from '../api/pantryApi'
import type {
  Ingredient,
  KitchenTool,
  ShoppingItem,
  IngredientCategory,
  KitchenToolType,
  PantrySummary,
} from '../types/pantry'
import {
  AlertIcon,
  BoxIcon,
  CategoryIcon,
  PencilIcon,
  SearchIcon,
  ToolIcon,
  TrashIcon,
} from '../components/PantryIcons'
import { PlusIcon } from '@/shared/components/Icons'
import { convertQuantity, getLowStockItems, type LowStockItem } from '../utils/lowStock'
import './PantryPage.css'

type Tab = 'ingredients' | 'tools' | 'shopping'
type Item = Ingredient | KitchenTool | ShoppingItem
type ExpiryFilter = 'all' | 'expired' | 'expiring_soon'
const EXPIRING_DAYS = 3

const categories = INGREDIENT_CATEGORIES

/** Màu nền ô icon theo nhóm, để phân biệt nhanh khi lướt danh sách. */
const categoryTone: Record<IngredientCategory, string> = {
  vegetable: 'green',
  fruit: 'red',
  meat: 'red',
  seafood: 'blue',
  dairy: 'blue',
  egg: 'amber',
  grain: 'amber',
  legume: 'green',
  nut: 'amber',
  spice: 'red',
  beverage: 'blue',
  other: 'slate',
}

const toolTypes: Record<KitchenToolType, string> = {
  cooking: 'Nấu ăn',
  preparation: 'Sơ chế',
  storage: 'Bảo quản',
  measuring: 'Đo lường',
  electrical: 'Thiết bị điện',
  other: 'Khác',
}

const tabs: { id: Tab; label: string }[] = [
  { id: 'ingredients', label: 'Nguyên liệu' },
  { id: 'tools', label: 'Dụng cụ' },
  { id: 'shopping', label: 'Cần mua' },
]

function daysUntil(date: string) {
  const today = new Date()
  const current = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  )
  const [year, month, day] = date.slice(0, 10).split('-').map(Number)
  return Math.round((Date.UTC(year, month - 1, day) - current) / 86400000)
}

function expiryLabel(date: string) {
  const days = daysUntil(date)
  if (days < 0) return `Đã hết hạn ${Math.abs(days)} ngày`
  if (days === 0) return 'Hết hạn hôm nay'
  return days <= EXPIRING_DAYS ? `Sắp hết hạn · còn ${days} ngày` : `Còn ${days} ngày`
}

function freshness(date: string): ExpiryFilter {
  const days = daysUntil(date)
  if (days < 0) return 'expired'
  if (days <= EXPIRING_DAYS) return 'expiring_soon'
  return 'all'
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Có lỗi xảy ra. Vui lòng thử lại.'
}

export function PantryPage() {
  const location = useLocation()
  const [tab, setTab] = useState<Tab>(() => new URLSearchParams(location.search).get('tab') === 'shopping' ? 'shopping' : 'ingredients')
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [tools, setTools] = useState<KitchenTool[]>([])
  const [shopping, setShopping] = useState<ShoppingItem[]>([])
  const [summary, setSummary] = useState<PantrySummary | null>(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Item | null>(null)
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [unit, setUnit] = useState('g')
  const [expiryDate, setExpiryDate] = useState('')
  const [category, setCategory] =
    useState<IngredientCategory>('vegetable')
  const [toolType, setToolType] =
    useState<KitchenToolType>('cooking')
  const [expiryFilter, setExpiryFilter] = useState<ExpiryFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState<IngredientCategory | 'all'>('all')
  const [reload, setReload] = useState(0)
  const [confirming, setConfirming] = useState<Item | null>(null)
  const [lowStockNotice, setLowStockNotice] = useState('')

  usePageTitle('Tủ nguyên liệu')

  useEffect(() => {
    let active = true

    Promise.all([
      ingredientApi.list(),
      kitchenToolApi.list(),
      shoppingItemApi.list(),
      pantrySummaryApi.get().catch(() => null),
    ])
      .then(([ingredientData, toolData, shoppingData, summaryData]) => {
        if (!active) return
        setIngredients(ingredientData)
        setTools(toolData)
        setShopping(shoppingData)
        setSummary(summaryData)
        setError('')
      })
      .catch((err: unknown) => {
        if (active) setError(errorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reload])

  const expiredCount = summary?.expiredCount ?? ingredients.filter(item => freshness(item.expiryDate) === 'expired').length
  const expiringSoonCount = summary?.expiringSoonCount ?? ingredients.filter(item => freshness(item.expiryDate) === 'expiring_soon').length
  const lowStockItems = getLowStockItems(ingredients)

  async function addLowStockToShopping(item: LowStockItem) {
    if (saving) return
    setSaving(true)
    setError('')
    setLowStockNotice('')
    try {
      const normalizedName = item.name.trim().toLocaleLowerCase('vi-VN')
      const existing = shopping.find((entry) => entry.status === 'pending'
        && entry.name.trim().toLocaleLowerCase('vi-VN') === normalizedName
        && convertQuantity(Number(entry.quantity), entry.unit, item.unit) !== null)
      if (existing) {
        const listed = convertQuantity(Number(existing.quantity), existing.unit, item.unit) ?? 0
        if (listed < item.missing) {
          const quantityInExistingUnit = convertQuantity(item.missing, item.unit, existing.unit) ?? item.missing
          const updated = await shoppingItemApi.update(existing.id, { quantity: Math.ceil(quantityInExistingUnit * 1000) / 1000 })
          setShopping((previous) => previous.map((entry) => entry.id === updated.id ? updated : entry))
        }
        setLowStockNotice(`${item.name} đã có trong danh sách Cần mua.`)
      } else {
        const created = await shoppingItemApi.create({ name: item.name, quantity: item.missing, unit: item.unit, status: 'pending' })
        setShopping((previous) => [...previous, created])
        setLowStockNotice(`Đã thêm ${item.name} vào danh sách Cần mua.`)
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  function refreshSummary() {
    setSummary(null)
    void pantrySummaryApi.get().then(setSummary).catch(() => {})
  }

  const items: Item[] =
    tab === 'ingredients'
      ? ingredients
      : tab === 'tools'
        ? tools
        : shopping

  const visibleItems = items.filter(item => {
    const matches = item.name
      .toLocaleLowerCase('vi')
      .includes(search.trim().toLocaleLowerCase('vi'))

    return matches && (tab !== 'ingredients' || categoryFilter === 'all' || ('category' in item && item.category === categoryFilter)) && (
      expiryFilter === 'all' ||
      tab !== 'ingredients' ||
      ('expiryDate' in item && freshness(item.expiryDate) === expiryFilter)
    )
  })

  function changeTab(next: Tab) {
    setTab(next)
    setSearch('')
    setExpiryFilter('all')
    setCategoryFilter('all')
    setFormOpen(false)
  }

  function openForm(item: Item | null = null) {
    setEditing(item)
    setName(item?.name ?? '')
    setQuantity(item && 'quantity' in item ? String(item.quantity) : '1')
    setUnit(item && 'unit' in item ? item.unit : 'g')
    setExpiryDate(item && 'expiryDate' in item ? item.expiryDate : '')
    setCategory(item && 'category' in item ? item.category : 'vegetable')
    setToolType(item && 'toolType' in item ? item.toolType : 'cooking')
    setError('')
    setFormOpen(true)
  }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || !name.trim()) return

    setSaving(true)
    setError('')

    try {
      if (tab === 'ingredients') {
        const payload = {
          name: name.trim(),
          quantity,
          unit: unit.trim(),
          expiryDate,
          category,
        }

        const result = editing
          ? await ingredientApi.update(editing.id, payload)
          : await ingredientApi.create(payload)

        setIngredients(previous =>
          editing
            ? previous.map(item => item.id === result.id ? result : item)
            : [...previous, result],
        )
        refreshSummary()
      } else if (tab === 'tools') {
        const payload = { name: name.trim(), toolType }

        const result = editing
          ? await kitchenToolApi.update(editing.id, payload)
          : await kitchenToolApi.create(payload)

        setTools(previous =>
          editing
            ? previous.map(item => item.id === result.id ? result : item)
            : [...previous, result],
        )
      } else {
        const payload = {
          name: name.trim(),
          quantity,
          unit: unit.trim(),
          status: editing && 'status' in editing
            ? editing.status
            : 'pending' as const,
        }

        const result = editing
          ? await shoppingItemApi.update(editing.id, payload)
          : await shoppingItemApi.create(payload)

        setShopping(previous =>
          editing
            ? previous.map(item => item.id === result.id ? result : item)
            : [...previous, result],
        )
      }

      setFormOpen(false)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function removeItem(item: Item) {
    if (saving) return
    setSaving(true)
    setError('')

    try {
      if ('expiryDate' in item) {
        await ingredientApi.remove(item.id)
        setIngredients(previous => previous.filter(x => x.id !== item.id))
        refreshSummary()
      } else if ('toolType' in item) {
        await kitchenToolApi.remove(item.id)
        setTools(previous => previous.filter(x => x.id !== item.id))
      } else {
        await shoppingItemApi.remove(item.id)
        setShopping(previous => previous.filter(x => x.id !== item.id))
      }
      setConfirming(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function togglePurchased(item: ShoppingItem) {
    if (saving) return
    setSaving(true)
    setError('')

    try {
      const result = await shoppingItemApi.update(item.id, {
        status: item.status === 'pending' ? 'purchased' : 'pending',
      })
      setShopping(previous =>
        previous.map(x => x.id === result.id ? result : x),
      )
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <AppPage>
      <div className="pantry-page">
        <header className="pantry-header">
          <div>
            <h1>Tủ nguyên liệu</h1>
            <p>
              {loading
                ? 'Đang tải dữ liệu...'
                : `${ingredients.length} nguyên liệu · ${tools.length} dụng cụ`}
            </p>
          </div>
          <button
            className="pantry-add"
            type="button"
            aria-label="Thêm mới"
            disabled={saving || loading}
            onClick={() => openForm()}
          >
            <PlusIcon className="icon" width={22} height={22} />
          </button>
        </header>

        <div className="pantry-search">
          <SearchIcon width={19} height={19} />
          <input
            aria-label="Tìm kiếm"
            placeholder={`Tìm ${tabs.find(x => x.id === tab)?.label.toLowerCase()}...`}
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </div>

        <div className="pantry-tabs">
          {tabs.map(item => (
            <button
              type="button"
              key={item.id}
              disabled={saving}
              aria-pressed={tab === item.id}
              className={tab === item.id ? 'active' : ''}
              onClick={() => changeTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'ingredients' && <label className="pantry-category-filter">
          Loại nguyên liệu
          <select value={categoryFilter} onChange={event => setCategoryFilter(event.target.value as IngredientCategory | 'all')}>
            <option value="all">Tất cả loại</option>
            {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>}

        {tab === 'ingredients' && !loading && (expiredCount > 0 || expiringSoonCount > 0) && (
          <div className="pantry-alerts" role="group" aria-label="Lọc nguyên liệu theo hạn dùng">
            {expiredCount > 0 && <button
              className="pantry-warning" data-status="expired" type="button"
              aria-pressed={expiryFilter === 'expired'}
              onClick={() => setExpiryFilter(previous => previous === 'expired' ? 'all' : 'expired')}
            >
              <AlertIcon className="pantry-warning-icon" width={20} height={20} aria-hidden="true" />
              <span><strong>{expiredCount} nguyên liệu đã hết hạn</strong><small>{expiryFilter === 'expired' ? 'Đang xem · chạm để bỏ lọc' : 'Chạm để xem và xử lý'}</small></span>
            </button>}
            {expiringSoonCount > 0 && <button
              className="pantry-warning" data-status="expiring" type="button"
              aria-pressed={expiryFilter === 'expiring_soon'}
              onClick={() => setExpiryFilter(previous => previous === 'expiring_soon' ? 'all' : 'expiring_soon')}
            >
              <AlertIcon className="pantry-warning-icon" width={20} height={20} aria-hidden="true" />
              <span><strong>{expiringSoonCount} nguyên liệu sắp hết hạn</strong><small>{expiryFilter === 'expiring_soon' ? 'Đang xem · chạm để bỏ lọc' : `Trong ${EXPIRING_DAYS} ngày tới · chạm để xem`}</small></span>
            </button>}
          </div>
        )}

        {tab === 'ingredients' && !loading && lowStockItems.length > 0 && (
          <section className="pantry-low-stock" aria-label="Nhắc mua nguyên liệu gần hết">
            <h2>{lowStockItems.length} nguyên liệu gần hết</h2>
            <p>Nhắc khi còn dưới 100 g, 100 ml hoặc 2 đơn vị. Chỉ tính các lô còn hạn.</p>
            {lowStockItems.map((item) => (
              <div className="pantry-low-stock-row" key={`${item.name}-${item.unit}`}>
                <span><strong>{item.name}</strong><small>Còn {item.available.toLocaleString('vi-VN')} {item.unit} · cần thêm {item.missing.toLocaleString('vi-VN')} {item.unit}</small></span>
                <button type="button" disabled={saving} onClick={() => void addLowStockToShopping(item)}>Cần mua</button>
              </div>
            ))}
            {lowStockNotice && <p className="pantry-low-stock-notice" role="status">{lowStockNotice}</p>}
          </section>
        )}

        {error && !formOpen && (
          <div className="pantry-error" role="alert">
            <p>{error}</p>
            <button type="button" disabled={saving || loading} onClick={() => {
              setLoading(true)
              setReload(previous => previous + 1)
            }}>
              Thử lại
            </button>
          </div>
        )}

        {loading ? (
          <div className="pantry-empty">Đang tải dữ liệu...</div>
        ) : (
          <div className="pantry-list">
            {visibleItems.length === 0 && !error && (
              <div className="pantry-empty">
                <BoxIcon className="pantry-empty-icon" width={34} height={34} />
                <h3>{search || expiryFilter !== 'all' || categoryFilter !== 'all' ? 'Không tìm thấy kết quả' : 'Chưa có dữ liệu'}</h3>
                <p>
                  {search || expiryFilter !== 'all' || categoryFilter !== 'all'
                    ? 'Thử từ khoá khác hoặc bỏ bộ lọc.'
                    : 'Thêm và quản lý đồ dùng trong căn bếp của bạn.'}
                </p>
                {search || expiryFilter !== 'all' || categoryFilter !== 'all' ? (
                  <button
                    type="button"
                    className="pantry-empty-action"
                    onClick={() => {
                      setSearch('')
                      setExpiryFilter('all')
                      setCategoryFilter('all')
                    }}
                  >
                    Xoá bộ lọc
                  </button>
                ) : (
                  <button
                    type="button"
                    className="pantry-empty-action"
                    onClick={() => openForm()}
                  >
                    <PlusIcon width={16} height={16} aria-hidden="true" />
                    Thêm {tabs.find((x) => x.id === tab)?.label.toLowerCase()}
                  </button>
                )}
              </div>
            )}

            {visibleItems.map(item => (
              <article className="pantry-item" key={`${tab}-${item.id}`}>
                {'status' in item ? (
                  <input
                    type="checkbox"
                    aria-label={`Đánh dấu đã mua ${item.name}`}
                    checked={item.status === 'purchased'}
                    disabled={saving}
                    onChange={() => void togglePurchased(item)}
                  />
                ) : (
                  <div
                    className="pantry-item-icon"
                    data-tone={
                      'category' in item ? categoryTone[item.category] : 'slate'
                    }
                    aria-hidden="true"
                  >
                    {'category' in item ? (
                      <CategoryIcon category={item.category} width={22} height={22} />
                    ) : (
                      <ToolIcon
                        toolType={(item as KitchenTool).toolType}
                        width={22}
                        height={22}
                      />
                    )}
                  </div>
                )}

                <div className="pantry-item-info">
                  <h3 className={'status' in item && item.status === 'purchased' ? 'purchased' : ''}>
                    {item.name}
                  </h3>
                  {'expiryDate' in item && (
                    <small className={freshness(item.expiryDate) === 'expired' ? 'expired' : freshness(item.expiryDate) === 'expiring_soon' ? 'expiring' : ''}>
                      {expiryLabel(item.expiryDate)} · {categories[item.category]}
                    </small>
                  )}
                  {'toolType' in item && <small>{toolTypes[item.toolType]}</small>}
                  {'status' in item && (
                    <small>{item.status === 'purchased' ? 'Đã mua' : 'Chưa mua'}</small>
                  )}
                </div>

                {'quantity' in item && (
                  <div className="pantry-quantity">
                    <span className="pantry-quantity-label">Số lượng</span>
                    <span className="pantry-quantity-value">
                      {Number(item.quantity).toLocaleString('vi-VN')}
                      <span className="pantry-quantity-unit">{item.unit}</span>
                    </span>
                  </div>
                )}

                <div className="pantry-actions">
                  <button
                    type="button"
                    disabled={saving}
                    aria-label={`Sửa ${item.name}`}
                    onClick={() => openForm(item)}
                  >
                    <PencilIcon width={17} height={17} />
                  </button>
                  <button
                    type="button"
                    className="danger"
                    disabled={saving}
                    aria-label={`Xoá ${item.name}`}
                    onClick={() => void removeItem(item)}
                  >
                    <TrashIcon width={17} height={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {tab === 'ingredients' && shopping.length > 0 && (
          <section className="pantry-shopping-preview">
            <header>
              <div>
                <h2>Cần mua</h2>
                <p>Danh sách mua sắm của bạn</p>
              </div>
              <button type="button" disabled={saving} onClick={() => changeTab('shopping')}>
                Xem tất cả
              </button>
            </header>

            {shopping.filter(item => item.status === 'pending').slice(0, 3).map(item => (
              <label key={item.id} className="pantry-shopping-row">
                <input
                  type="checkbox"
                  checked={false}
                  disabled={saving}
                  onChange={() => void togglePurchased(item)}
                />
                <span>{item.name}</span>
                <small>{Number(item.quantity).toLocaleString('vi-VN')} {item.unit}</small>
              </label>
            ))}
          </section>
        )}
      </div>


      {formOpen && (
        <div className="pantry-modal-backdrop">
          <section className="pantry-modal" role="dialog" aria-modal="true" aria-labelledby="pantry-form-title">
            <header>
              <h2 id="pantry-form-title">
                {editing ? 'Chỉnh sửa' : 'Thêm'} {tabs.find(x => x.id === tab)?.label.toLowerCase()}
              </h2>
              <button type="button" aria-label="Đóng" disabled={saving} onClick={() => setFormOpen(false)}>×</button>
            </header>

            <form onSubmit={saveItem}>
              <label>
                Tên
                <input required maxLength={tab === 'ingredients' ? 150 : 255}
                  value={name} onChange={event => setName(event.target.value)} />
              </label>

              {tab !== 'tools' && (
                <div className="pantry-form-row">
                  <label>
                    Số lượng
                    <input type="number" min="0.001" max="999999999.999"
                      step="0.001" required value={quantity}
                      onChange={event => setQuantity(event.target.value)} />
                  </label>
                  <label>
                    Đơn vị
                    <input required maxLength={tab === 'ingredients' ? 30 : 50}
                      value={unit} onChange={event => setUnit(event.target.value)} />
                  </label>
                </div>
              )}

              {tab === 'ingredients' && (
                <>
                  <label>
                    Hạn sử dụng
                    <input type="date" required value={expiryDate}
                      onChange={event => setExpiryDate(event.target.value)} />
                  </label>
                  <label>
                    Danh mục
                    <select value={category}
                      onChange={event => setCategory(event.target.value as IngredientCategory)}>
                      {Object.entries(categories).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {tab === 'tools' && (
                <label>
                  Loại dụng cụ
                  <select value={toolType}
                    onChange={event => setToolType(event.target.value as KitchenToolType)}>
                    {Object.entries(toolTypes).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
              )}

              {error && <p className="pantry-error" role="alert">{error}</p>}

              <button className="pantry-submit" type="submit" disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </button>
            </form>
          </section>
        </div>
      )}

      {confirming && (
        <ConfirmDialog
          options={{
            title: 'Xoá khỏi tủ?',
            message: `Bạn có chắc muốn xoá "${confirming.name}"? Thao tác này không thể hoàn tác.`,
            confirmLabel: 'Xoá',
            cancelLabel: 'Giữ lại',
            tone: 'danger',
          }}
          isBusy={saving}
          onConfirm={() => void removeItem(confirming)}
          onCancel={() => {
            if (!saving) setConfirming(null)
          }}
        />
      )}
    </AppPage>
  )
}
