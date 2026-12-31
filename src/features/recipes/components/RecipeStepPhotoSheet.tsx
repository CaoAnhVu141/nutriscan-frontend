import { useState } from 'react'
import { CloseIcon } from '@/shared/components/Icons'
import { recipeApi, type RecipeStepPhotoCheck } from '../api/recipeApi'
import type { SavedRecipe } from '../types/recipe'
import './RecipeStepPhotoSheet.css'

const statusLabels = { in_progress: 'Đang thực hiện', nearly_ready: 'Gần đạt', needs_action: 'Cần xử lý', unclear: 'Chưa đủ rõ' }

export function RecipeStepPhotoSheet({ recipe, stepNumber, onClose }: { recipe: SavedRecipe; stepNumber: number; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [result, setResult] = useState<RecipeStepPhotoCheck | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  function choose(next: File | null) { setFile(next); setResult(null); setError(''); if (next) setPreview(URL.createObjectURL(next)); else setPreview('') }
  async function check() { if (!file || busy) return; setBusy(true); setError(''); try { setResult(await recipeApi.checkStepPhoto(recipe.id, stepNumber, recipe.servings, file)) } catch (reason) { setError(reason instanceof Error ? reason.message : 'Chưa kiểm tra được ảnh. Vui lòng thử lại.') } finally { setBusy(false) } }
  return <div className="step-photo-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}><section className="step-photo-sheet" role="dialog" aria-modal="true" aria-labelledby="step-photo-title"><header><div><span>✦ KIỂM TRA BẰNG ẢNH</span><h2 id="step-photo-title">Bước {stepNumber} đang đạt chưa?</h2><p>AI sẽ nhìn màu sắc, độ sánh và dấu hiệu cháy trong ảnh.</p></div><button type="button" onClick={onClose} aria-label="Đóng" disabled={busy}><CloseIcon width={18} height={18} /></button></header>{preview ? <img className="step-photo-preview" src={preview} alt="Ảnh món đang nấu" /> : <label className="step-photo-picker"><input type="file" accept="image/*" capture="environment" onChange={(event) => choose(event.target.files?.[0] ?? null)} /><span>Chụp ảnh món đang nấu</span><small>Ảnh rõ, đủ sáng sẽ cho nhận xét tốt hơn</small></label>}{file && !result && <button className="step-photo-primary" type="button" disabled={busy} onClick={() => void check()}>{busy ? 'AI đang kiểm tra…' : 'Kiểm tra ảnh'}</button>}{result && <div className="step-photo-result"><div className="step-photo-status" data-status={result.status}>{statusLabels[result.status]} · {result.confidence}% chắc chắn</div><p>{result.assessment}</p><div className="step-photo-next"><strong>Bước tiếp theo</strong><span>{result.nextAction}</span></div>{result.warning && <p className="step-photo-warning">⚠ {result.warning}</p>}<button className="step-photo-secondary" type="button" onClick={() => choose(null)}>Chụp lại</button></div>}{error && <p className="step-photo-error" role="alert">{error}</p>}</section></div>
}
