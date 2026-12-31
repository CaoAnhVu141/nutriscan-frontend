import { useState } from 'react'
import { CloseIcon } from '@/shared/components/Icons'
import { mealPlanApi } from '../api/mealPlanApi'
import type { PrepPhase, PrepPlan } from '../types/mealPlan'
import './PrepPlanSheet.css'

const phaseLabel: Record<PrepPhase, string> = { wash: 'Rửa', cut: 'Cắt', marinate: 'Ướp', cook: 'Nấu', finish: 'Hoàn thiện' }

export function PrepPlanSheet({ planId, onClose }: { planId: number; onClose: () => void }) {
  const [plan, setPlan] = useState<PrepPlan | null>(null)
  const [done, setDone] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function create() { setBusy(true); setError(''); try { setPlan(await mealPlanApi.prepPlan(planId)) } catch (reason) { setError(reason instanceof Error ? reason.message : 'Không lập được kế hoạch sơ chế.') } finally { setBusy(false) } }
  function toggle(id: string) { setDone((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]) }
  return <div className="prep-plan-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}><section className="prep-plan-sheet" role="dialog" aria-modal="true" aria-labelledby="prep-plan-title"><header><div><span>✦ TRỢ LÝ SƠ CHẾ</span><h2 id="prep-plan-title">Chuẩn bị thông minh</h2><p>Gộp việc trùng nhau và tận dụng thời gian chờ để nấu nhanh hơn.</p></div><button type="button" onClick={onClose} aria-label="Đóng"><CloseIcon width={18} height={18} /></button></header>{!plan ? <><div className="prep-plan-empty"><strong>Lập checklist cho thực đơn này</strong><span>AI sẽ sắp thứ tự rửa, cắt, ướp và nấu cho các món trong kế hoạch.</span></div>{error && <p className="prep-plan-error" role="alert">{error}</p>}<button className="prep-plan-primary" type="button" disabled={busy} onClick={() => void create()}>{busy ? 'AI đang sắp xếp…' : 'Lập kế hoạch sơ chế'}</button></> : <><div className="prep-plan-summary"><strong>Khoảng {plan.totalMinutes} phút</strong><span>{plan.note}</span></div><ol className="prep-plan-tasks">{plan.tasks.map((task) => <li key={task.id} className={done.includes(task.id) ? 'is-done' : ''}><button type="button" onClick={() => toggle(task.id)} aria-label={done.includes(task.id) ? 'Bỏ đánh dấu' : 'Đánh dấu hoàn thành'}><span>{done.includes(task.id) ? '✓' : ''}</span></button><div><div className="prep-plan-task-top"><b>{phaseLabel[task.phase]}</b><small>{task.minutes} phút{task.parallelizable ? ' · Có thể làm song song' : ''}</small></div><strong>{task.title}</strong><p>{task.instruction}</p>{task.mealTitles.length > 0 && <em>{task.mealTitles.join(' · ')}</em>}</div></li>)}</ol><button className="prep-plan-secondary" type="button" onClick={() => { setPlan(null); setDone([]) }}>Lập lại kế hoạch</button></>}</section></div>
}
