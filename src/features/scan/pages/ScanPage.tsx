import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppPage } from '@/shared/components/AppPage'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import { INGREDIENT_CATEGORIES } from '@/features/pantry/constants/ingredientCategories'
import { ingredientApi } from '@/features/pantry/api/pantryApi'
import type { Ingredient, IngredientCategory } from '@/features/pantry/types/pantry'
import { scanImage, saveIngredients } from '../api/scanApi'
import type { ScanRow } from '../types/scan'
import './ScanPage.css'
const categories = INGREDIENT_CATEGORIES
type ScanField = 'name' | 'quantity' | 'unit' | 'expiryDate'
type RowErrors = Partial<Record<ScanField, string>>
type DuplicateMatches = Record<number, Ingredient[]>

function sameText(a: string, b: string) {
  return a.trim().replace(/\s+/g, ' ').toLocaleLowerCase() === b.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function matchingBatches(row: ScanRow, pantry: Ingredient[]) {
  return pantry.filter(item => sameText(item.name, row.name) && sameText(item.unit, row.unit) && item.expiryDate === row.expiryDate)
}

function validateRow(row: ScanRow): RowErrors {
  const errors: RowErrors = {}
  const name = row.name.trim()
  const unit = row.unit.trim()
  const quantity = String(row.quantity).trim()
  if (!name) errors.name = 'Vui lòng nhập tên nguyên liệu.'
  else if (name.length > 150) errors.name = 'Tên không được quá 150 ký tự.'
  if (!quantity) errors.quantity = 'Vui lòng nhập số lượng.'
  else if (!/^\d+(\.\d{1,3})?$/.test(quantity) || Number(quantity) <= 0 || Number(quantity) > 999999999.999) errors.quantity = 'Nhập số lớn hơn 0, tối đa 3 chữ số thập phân.'
  if (!unit) errors.unit = 'Vui lòng nhập đơn vị.'
  else if (unit.length > 30) errors.unit = 'Đơn vị không được quá 30 ký tự.'
  if (!row.expiryDate) errors.expiryDate = 'Vui lòng chọn hạn sử dụng.'
  return errors
}

export function ScanPage() {
  const navigate = useNavigate()
  const [file,setFile] = useState<File|null>(null)
  const [preview,setPreview] = useState('')
  const [rows,setRows] = useState<ScanRow[]>([])
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [fieldErrors,setFieldErrors] = useState<Record<number, RowErrors>>({})
  const [duplicateMatches,setDuplicateMatches] = useState<DuplicateMatches>({})
  const [duplicateChoices,setDuplicateChoices] = useState<Record<number, string>>({})
  const [done,setDone] = useState(false)
  usePageTitle('Quét nguyên liệu')
  useEffect(() => { return () => { if (preview) URL.revokeObjectURL(preview) } }, [preview])
  function choose(next?: File) {
    if (!next) return
    setError(''); setFieldErrors({}); setDuplicateMatches({}); setDuplicateChoices({}); setRows([]); setDone(false); setFile(null); setPreview('')
    if (!['image/jpeg','image/png','image/webp'].includes(next.type) || next.size > 5*1024*1024) { setError('Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.'); return }
    setFile(next); setPreview(URL.createObjectURL(next))
  }
  function update(i:number, patch:Partial<ScanRow>) {
    setRows(old => old.map((r,j) => i===j ? {...r,...patch} : r))
    setError('')
    setDuplicateMatches({})
    setDuplicateChoices({})
    setFieldErrors(old => {
      const current = old[i]
      if (!current) return old
      const next = { ...old }
      if (patch.selected === false) { delete next[i]; return next }
      const remaining = { ...current }
      for (const field of Object.keys(patch) as (keyof ScanRow)[]) {
        if (field in remaining) delete remaining[field as ScanField]
      }
      if (Object.keys(remaining).length) next[i] = remaining
      else delete next[i]
      return next
    })
  }
  function addManualRow() {
    setRows(old => [{
      name: '', category: 'other', quantity: '', unit: '', expiryDate: '',
      confidence: 0, selected: true, quantityDetected: false, manual: true,
    }, ...old])
    setError('')
    setFieldErrors({})
    setDuplicateMatches({})
    setDuplicateChoices({})
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>('.scan-result fieldset input')?.focus())
  }
  async function scan() {
    if (!file || busy) return
    setBusy(true); setError(''); setFieldErrors({}); setDuplicateMatches({}); setDuplicateChoices({}); setRows([]); setDone(false)
    try { const result=await scanImage(file); setRows(result.detectedIngredients.map(r=>({...r, selected:r.confidence>=60, quantity:r.quantity == null ? '' : String(r.quantity), unit:r.unit ?? '', quantityDetected:r.quantity != null && r.unit != null, expiryDate:''}))); setDone(true) }
    catch(e) { setError(e instanceof Error ? e.message : 'Quét thất bại.') } finally { setBusy(false) }
  }
  async function save() {
    const selected=rows.map((row,index)=>({row,index})).filter(({row})=>row.selected)
    if (!selected.length || busy) return
    if (selected.length>50) { setError('Chỉ có thể lưu tối đa 50 nguyên liệu mỗi lần.'); return }
    const nextErrors: Record<number, RowErrors> = {}
    for (const {row,index} of selected) {
      const rowErrors = validateRow(row)
      if (Object.keys(rowErrors).length) nextErrors[index] = rowErrors
    }
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      setError('Hãy điền các ô được đánh dấu trước khi lưu.')
      requestAnimationFrame(() => document.querySelector<HTMLInputElement>('.scan-result [aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true); setError('')
    try {
      if (!Object.keys(duplicateMatches).length) {
        const pantry = await ingredientApi.list()
        const matches: DuplicateMatches = {}
        for (const {row,index} of selected) {
          const same = matchingBatches(row, pantry)
          if (same.length) matches[index] = same
        }
        if (Object.keys(matches).length) {
          setDuplicateMatches(matches)
          setError('Có nguyên liệu trùng tên, đơn vị và hạn dùng. Hãy chọn cách lưu cho từng nguyên liệu được đánh dấu.')
          requestAnimationFrame(() => document.querySelector<HTMLSelectElement>('.scan-duplicate-select')?.focus())
          return
        }
      }
      const unresolved = selected.find(({index}) => duplicateMatches[index]?.length && !duplicateChoices[index])
      if (unresolved) {
        setError('Hãy chọn thêm lô mới hoặc cộng vào lô cũ trước khi lưu.')
        requestAnimationFrame(() => document.querySelector<HTMLSelectElement>(`#scan-duplicate-${unresolved.index}`)?.focus())
        return
      }
      await saveIngredients(selected.map(({row,index})=>({
        name:row.name.trim(), category:row.category, quantity:row.quantity,
        unit:row.unit.trim(), expiryDate:row.expiryDate,
        ...(duplicateChoices[index]?.startsWith('merge:') ? {mergeIntoId:Number(duplicateChoices[index].slice(6))} : {}),
      })))
      navigate('/pantry')
    }
    catch(e) { setError(e instanceof Error ? e.message : 'Lưu thất bại.') } finally { setBusy(false) }
  }
  return <AppPage><div className="scan-page">
    <header><span className="scan-tag">NUTRISCAN AI</span><h1>Quét nguyên liệu</h1><p>Chụp hoặc tải ảnh để nhận diện thực phẩm trong căn bếp.</p></header>
    <section className="scan-card"><label className="scan-upload">{preview ? <><img src={preview} alt="Ảnh nguyên liệu đã chọn"/><strong className="scan-upload-action">Đổi ảnh khác</strong><span className="scan-file-name">{file?.name}</span></> : <><span className="scan-camera" aria-hidden="true">◎</span><strong className="scan-upload-action">Chọn ảnh nguyên liệu</strong><small>JPG, PNG, WebP · tối đa 5 MB</small></>}<input className="scan-file-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Chọn ảnh nguyên liệu từ thiết bị" disabled={busy} onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/></label>
    <label className="scan-capture"><span aria-hidden="true">▣</span> Chụp ảnh bằng camera<input className="scan-file-input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" aria-label="Chụp ảnh nguyên liệu bằng camera" disabled={busy} onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/></label>
    <button className="scan-primary" disabled={!file||busy} onClick={()=>void scan()}>{busy?'Đang xử lý…':'✦ Bắt đầu quét'}</button></section>
    <p className="scan-note">AI chỉ điền số lượng khi có thể đếm từ ảnh. Hãy kiểm tra số lượng và nhập hạn sử dụng trước khi lưu. Nguyên liệu cùng tên nhưng khác hạn dùng sẽ được lưu thành lô riêng.</p>
    {done && <section><div className="scan-results-heading"><h2>Kết quả nhận diện ({rows.length})</h2>{rows.length > 0 && <button type="button" disabled={busy || rows.length >= 50} onClick={addManualRow}>+ Thêm thủ công</button>}</div>{rows.length === 0 && <div className="scan-empty-result" role="status"><h3>Chưa nhận diện được nguyên liệu</h3><p>Ảnh này chưa cho kết quả rõ ràng. Bạn có thể thử ảnh khác hoặc tự thêm nguyên liệu.</p><button type="button" disabled={busy} onClick={addManualRow}>+ Thêm nguyên liệu thủ công</button></div>}{rows.map((r,i)=><article className="scan-card scan-result" key={i}><label className="scan-check"><input type="checkbox" checked={r.selected} disabled={busy} onChange={e=>update(i,{selected:e.target.checked})}/><strong>{r.name || 'Nguyên liệu mới'}</strong><span>{r.manual ? 'Thủ công' : `${r.confidence}%`}</span></label>{!r.manual && <progress max={100} value={r.confidence}/>}{!r.manual && r.confidence<60 && <small>Độ tin cậy thấp, cần xác nhận.</small>}<fieldset disabled={busy||!r.selected}><label>Tên<input maxLength={150} value={r.name} aria-invalid={Boolean(fieldErrors[i]?.name)} aria-describedby={fieldErrors[i]?.name ? `scan-name-error-${i}` : undefined} onChange={e=>update(i,{name:e.target.value})}/>{fieldErrors[i]?.name && <small className="scan-field-error" id={`scan-name-error-${i}`}>{fieldErrors[i].name}</small>}</label><label>Danh mục<select value={r.category} onChange={e=>update(i,{category:e.target.value as IngredientCategory})}>{Object.entries(categories).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><div className="scan-grid"><label>Số lượng<input type="number" inputMode="decimal" min="0.001" step="0.001" value={r.quantity} aria-invalid={Boolean(fieldErrors[i]?.quantity)} aria-describedby={fieldErrors[i]?.quantity ? `scan-quantity-error-${i}` : undefined} onChange={e=>update(i,{quantity:e.target.value,quantityDetected:false})}/>{fieldErrors[i]?.quantity && <small className="scan-field-error" id={`scan-quantity-error-${i}`}>{fieldErrors[i].quantity}</small>}</label><label>Đơn vị<input maxLength={30} placeholder="g, kg, quả…" value={r.unit} aria-invalid={Boolean(fieldErrors[i]?.unit)} aria-describedby={fieldErrors[i]?.unit ? `scan-unit-error-${i}` : undefined} onChange={e=>update(i,{unit:e.target.value,quantityDetected:false})}/>{fieldErrors[i]?.unit && <small className="scan-field-error" id={`scan-unit-error-${i}`}>{fieldErrors[i].unit}</small>}</label></div><p className="scan-quantity-hint">{r.quantityDetected ? 'Số lượng AI ước tính từ ảnh; bạn có thể chỉnh lại.' : r.quantity === '' || !r.unit.trim() ? 'Vui lòng nhập số lượng và đơn vị trước khi lưu.' : r.manual ? 'Nguyên liệu do bạn thêm thủ công.' : 'Số lượng đã được bạn chỉnh sửa.'}</p><label>Hạn sử dụng<input type="date" value={r.expiryDate} aria-invalid={Boolean(fieldErrors[i]?.expiryDate)} aria-describedby={fieldErrors[i]?.expiryDate ? `scan-expiry-error-${i}` : undefined} onChange={e=>update(i,{expiryDate:e.target.value})}/>{fieldErrors[i]?.expiryDate && <small className="scan-field-error" id={`scan-expiry-error-${i}`}>{fieldErrors[i].expiryDate}</small>}</label></fieldset>{r.selected && duplicateMatches[i]?.length > 0 && <div className="scan-duplicate"><label htmlFor={`scan-duplicate-${i}`}>Đã có lô cùng tên, đơn vị và hạn dùng trong tủ</label><select id={`scan-duplicate-${i}`} className="scan-duplicate-select" value={duplicateChoices[i] ?? ''} disabled={busy} onChange={e=>{setDuplicateChoices(old=>({...old,[i]:e.target.value}));setError('')}}><option value="">Chọn cách lưu</option><option value="new">Thêm lô mới</option>{duplicateMatches[i].map(item=><option key={item.id} value={`merge:${item.id}`}>Cộng vào lô #{item.id} (đang có {item.quantity} {item.unit})</option>)}</select></div>}</article>)}{error && <p className="scan-error" role="alert">{error}</p>}{rows.length>0 && <button className="scan-primary" disabled={busy||!rows.some(r=>r.selected)} onClick={()=>void save()}>{Object.keys(duplicateMatches).length ? 'Xác nhận lưu nguyên liệu' : `Lưu ${rows.filter(r=>r.selected).length} nguyên liệu vào tủ`}</button>}</section>}
    {!done && error && <p className="scan-error" role="alert">{error}</p>}
  </div></AppPage>
}
