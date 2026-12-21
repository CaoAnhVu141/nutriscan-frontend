import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppPage } from '@/shared/components/AppPage'
import { usePageTitle } from '@/shared/hooks/usePageTitle'
import { INGREDIENT_CATEGORIES } from '@/features/pantry/constants/ingredientCategories'
import type { IngredientCategory } from '@/features/pantry/types/pantry'
import { scanImage, saveIngredients } from '../api/scanApi'
import type { ScanRow } from '../types/scan'
import './ScanPage.css'
const categories = INGREDIENT_CATEGORIES
export function ScanPage() {
  const navigate = useNavigate()
  const [file,setFile] = useState<File|null>(null)
  const [preview,setPreview] = useState('')
  const [rows,setRows] = useState<ScanRow[]>([])
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [done,setDone] = useState(false)
  usePageTitle('Quét nguyên liệu')
  useEffect(() => { return () => { if (preview) URL.revokeObjectURL(preview) } }, [preview])
  function choose(next?: File) {
    if (!next) return
    setError(''); setRows([]); setDone(false); setFile(null); setPreview('')
    if (!['image/jpeg','image/png','image/webp'].includes(next.type) || next.size > 5*1024*1024) { setError('Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.'); return }
    setFile(next); setPreview(URL.createObjectURL(next))
  }
  function update(i:number, patch:Partial<ScanRow>) { setRows(old => old.map((r,j) => i===j ? {...r,...patch} : r)) }
  async function scan() {
    if (!file || busy) return
    setBusy(true); setError(''); setRows([]); setDone(false)
    try { const result=await scanImage(file); setRows(result.detectedIngredients.map(r=>({...r, selected:r.confidence>=60, quantity:r.quantity == null ? '' : String(r.quantity), unit:r.unit ?? '', quantityDetected:r.quantity != null && r.unit != null, expiryDate:''}))); setDone(true) }
    catch(e) { setError(e instanceof Error ? e.message : 'Quét thất bại.') } finally { setBusy(false) }
  }
  async function save() {
    const selected=rows.filter(r=>r.selected)
    if (!selected.length || busy) return
    if (selected.length>50 || selected.some(r=>!r.name.trim() || r.name.trim().length>150 || !r.unit.trim() || r.unit.trim().length>30 || !r.expiryDate || !/^\d+(\.\d{1,3})?$/.test(String(r.quantity)) || Number(r.quantity)<=0 || Number(r.quantity)>999999999.999)) { setError('Kiểm tra tên, số lượng, đơn vị và hạn sử dụng; tối đa 50 nguyên liệu.'); return }
    setBusy(true); setError('')
    try { await saveIngredients(selected.map(r=>({name:r.name.trim(),category:r.category,quantity:r.quantity,unit:r.unit.trim(),expiryDate:r.expiryDate}))); navigate('/pantry') }
    catch(e) { setError(e instanceof Error ? e.message : 'Lưu thất bại.') } finally { setBusy(false) }
  }
  return <AppPage><div className="scan-page">
    <header><span className="scan-tag">NUTRISCAN AI</span><h1>Quét nguyên liệu</h1><p>Chụp hoặc tải ảnh để nhận diện thực phẩm trong căn bếp.</p></header>
    <section className="scan-card"><label className="scan-upload">{preview ? <><img src={preview} alt="Ảnh nguyên liệu đã chọn"/><strong className="scan-upload-action">Đổi ảnh khác</strong><span className="scan-file-name">{file?.name}</span></> : <><span className="scan-camera" aria-hidden="true">◎</span><strong className="scan-upload-action">Chọn ảnh nguyên liệu</strong><small>JPG, PNG, WebP · tối đa 5 MB</small></>}<input className="scan-file-input" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Chọn ảnh nguyên liệu từ thiết bị" disabled={busy} onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/></label>
    <label className="scan-capture"><span aria-hidden="true">▣</span> Chụp ảnh bằng camera<input className="scan-file-input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" aria-label="Chụp ảnh nguyên liệu bằng camera" disabled={busy} onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/></label>
    <button className="scan-primary" disabled={!file||busy} onClick={()=>void scan()}>{busy?'Đang xử lý…':'✦ Bắt đầu quét'}</button></section>
    <p className="scan-note">AI chỉ điền số lượng khi có thể đếm từ ảnh. Hãy kiểm tra số lượng và nhập hạn sử dụng trước khi lưu.</p>
    {done && <section><h2>Kết quả nhận diện ({rows.length})</h2>{!rows.length && <p>Không tìm thấy nguyên liệu.</p>}{rows.map((r,i)=><article className="scan-card scan-result" key={i}><label className="scan-check"><input type="checkbox" checked={r.selected} disabled={busy} onChange={e=>update(i,{selected:e.target.checked})}/><strong>{r.name}</strong><span>{r.confidence}%</span></label><progress max={100} value={r.confidence}/>{r.confidence<60 && <small>Độ tin cậy thấp, cần xác nhận.</small>}<fieldset disabled={busy||!r.selected}><label>Tên<input maxLength={150} value={r.name} onChange={e=>update(i,{name:e.target.value})}/></label><label>Danh mục<select value={r.category} onChange={e=>update(i,{category:e.target.value as IngredientCategory})}>{Object.entries(categories).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><div className="scan-grid"><label>Số lượng<input type="number" inputMode="decimal" min="0.001" step="0.001" value={r.quantity} onChange={e=>update(i,{quantity:e.target.value,quantityDetected:false})}/></label><label>Đơn vị<input maxLength={30} placeholder="g, kg, quả…" value={r.unit} onChange={e=>update(i,{unit:e.target.value,quantityDetected:false})}/></label></div><p className="scan-quantity-hint">{r.quantityDetected ? 'Số lượng AI ước tính từ ảnh; bạn có thể chỉnh lại.' : r.quantity === '' || !r.unit.trim() ? 'Vui lòng nhập số lượng và đơn vị trước khi lưu.' : 'Số lượng đã được bạn chỉnh sửa.'}</p><label>Hạn sử dụng<input type="date" value={r.expiryDate} onChange={e=>update(i,{expiryDate:e.target.value})}/></label></fieldset></article>)}{rows.length>0 && <button className="scan-primary" disabled={busy||!rows.some(r=>r.selected)} onClick={()=>void save()}>Lưu {rows.filter(r=>r.selected).length} nguyên liệu vào tủ</button>}</section>}
    {error && <p className="scan-error" role="alert">{error}</p>}
  </div></AppPage>
}
