import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BottomNav } from '@/shared/components/BottomNav'
import type { IngredientCategory } from '@/features/pantry/types/pantry'
import { scanImage, saveIngredients } from '../api/scanApi'
import type { ScanRow } from '../types/scan'
import './ScanPage.css'
const categories: Record<IngredientCategory, string> = { vegetable:'Rau củ', fruit:'Trái cây', meat:'Thịt', seafood:'Hải sản', dairy:'Sữa', egg:'Trứng', grain:'Ngũ cốc', legume:'Đậu', nut:'Các loại hạt', spice:'Gia vị', beverage:'Đồ uống', other:'Khác' }
export function ScanPage() {
  const navigate = useNavigate()
  const [file,setFile] = useState<File|null>(null)
  const [preview,setPreview] = useState('')
  const [rows,setRows] = useState<ScanRow[]>([])
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [done,setDone] = useState(false)
  useEffect(() => { document.title = 'Quét nguyên liệu | NutriScan' }, [])
  useEffect(() => { if (!file) { setPreview(''); return }; const url=URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url) }, [file])
  function choose(next?: File) {
    if (!next) return
    setError(''); setRows([]); setDone(false); setFile(null)
    if (!['image/jpeg','image/png','image/webp'].includes(next.type) || next.size > 5*1024*1024) { setError('Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.'); return }
    setFile(next)
  }
  function update(i:number, patch:Partial<ScanRow>) { setRows(old => old.map((r,j) => i===j ? {...r,...patch} : r)) }
  async function scan() {
    if (!file || busy) return
    setBusy(true); setError(''); setRows([]); setDone(false)
    try { const result=await scanImage(file); setRows(result.detectedIngredients.map(r=>({...r, selected:r.confidence>=60, quantity:'', unit:'', expiryDate:''}))); setDone(true) }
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
  return <main className="app-shell"><div className="scan-page">
    <header><span className="scan-tag">NUTRISCAN AI</span><h1>Quét nguyên liệu</h1><p>Chụp hoặc tải ảnh để nhận diện thực phẩm trong căn bếp.</p></header>
    <section className="scan-card"><label className="scan-upload">{preview ? <img src={preview} alt="Ảnh nguyên liệu"/> : <><span className="scan-camera">◎</span><strong>Chọn ảnh nguyên liệu</strong><small>JPG, PNG, WebP · tối đa 5 MB</small></>}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/></label>
    <label className="scan-capture">Chụp ảnh<input type="file" accept="image/*" capture="environment" disabled={busy} onChange={e=>{choose(e.target.files?.[0]);e.target.value=''}}/></label>
    <button className="scan-primary" disabled={!file||busy} onClick={()=>void scan()}>{busy?'Đang xử lý…':'✦ Bắt đầu quét'}</button></section>
    <p className="scan-note">Kết quả phụ thuộc chế độ AI của máy chủ (thật hoặc giả lập). Hãy kiểm tra trước khi lưu.</p>
    {done && <section><h2>Kết quả nhận diện ({rows.length})</h2>{!rows.length && <p>Không tìm thấy nguyên liệu.</p>}{rows.map((r,i)=><article className="scan-card scan-result" key={i}><label className="scan-check"><input type="checkbox" checked={r.selected} disabled={busy} onChange={e=>update(i,{selected:e.target.checked})}/><strong>{r.name}</strong><span>{r.confidence}%</span></label><progress max={100} value={r.confidence}/>{r.confidence<60 && <small>Độ tin cậy thấp, cần xác nhận.</small>}<fieldset disabled={busy||!r.selected}><label>Tên<input maxLength={150} value={r.name} onChange={e=>update(i,{name:e.target.value})}/></label><label>Danh mục<select value={r.category} onChange={e=>update(i,{category:e.target.value as IngredientCategory})}>{Object.entries(categories).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><div className="scan-grid"><label>Số lượng<input type="number" min="0.001" step="0.001" value={r.quantity} onChange={e=>update(i,{quantity:e.target.value})}/></label><label>Đơn vị<input maxLength={30} placeholder="g, kg, quả…" value={r.unit} onChange={e=>update(i,{unit:e.target.value})}/></label></div><label>Hạn sử dụng<input type="date" value={r.expiryDate} onChange={e=>update(i,{expiryDate:e.target.value})}/></label></fieldset></article>)}{rows.length>0 && <button className="scan-primary" disabled={busy||!rows.some(r=>r.selected)} onClick={()=>void save()}>Lưu {rows.filter(r=>r.selected).length} nguyên liệu vào tủ</button>}</section>}
    {error && <p className="scan-error" role="alert">{error}</p>}
  </div><BottomNav/></main>
}