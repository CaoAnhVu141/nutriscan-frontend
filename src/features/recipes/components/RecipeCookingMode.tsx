import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from '@/shared/components/Icons'
import type { SavedRecipe } from '../types/recipe'
import { formatQuantity } from '../utils/availability'
import { recipeApi, type CookingChatTurn, type RecipeAdjustmentResult } from '../api/recipeApi'
import { RecipeAdjustmentSheet } from './RecipeAdjustmentSheet'
import { RecipeStepPhotoSheet } from './RecipeStepPhotoSheet'
import './RecipeCookingMode.css'

interface TimerState {
  remainingSeconds: number
  endsAt: number | null
}

interface CookingSession {
  stepIndex: number
  timers: Record<number, TimerState>
}

function sessionKey(recipe: SavedRecipe) {
  return `nutriscan-cooking:${recipe.id}:${recipe.servings}`
}

function loadSession(recipe: SavedRecipe): CookingSession {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey(recipe)) ?? 'null') as CookingSession | null
    if (saved && Number.isInteger(saved.stepIndex) && saved.stepIndex >= 0 && saved.stepIndex < recipe.steps.length && saved.timers && typeof saved.timers === 'object') {
      return saved
    }
  } catch { /* Trình duyệt có thể chặn sessionStorage. */ }
  return { stepIndex: 0, timers: {} }
}

function secondsLeft(timer: TimerState | undefined, durationMinutes: number, now: number) {
  if (!timer) return durationMinutes * 60
  if (timer.endsAt === null) return Math.max(0, timer.remainingSeconds)
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000))
}

function clockLabel(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export function RecipeCookingMode({ recipe, onClose, onFinish }: { recipe: SavedRecipe; onClose: () => void; onFinish: () => void }) {
  const [adjustedSteps, setAdjustedSteps] = useState<SavedRecipe['steps'] | null>(null)
  const [adjustmentOpen, setAdjustmentOpen] = useState(false)
  const [stepPhotoOpen, setStepPhotoOpen] = useState(false)
  const activeRecipe = useMemo(() => adjustedSteps ? { ...recipe, steps: adjustedSteps } : recipe, [adjustedSteps, recipe])
  const steps = useMemo(() => [...activeRecipe.steps].sort((a, b) => a.stepNumber - b.stepNumber), [activeRecipe.steps])
  const [session, setSession] = useState<CookingSession>(() => loadSession(recipe))
  const [now, setNow] = useState(Date.now)
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [chat, setChat] = useState<CookingChatTurn[]>([])
  const [draft, setDraft] = useState('')
  const [asking, setAsking] = useState(false)
  const [askError, setAskError] = useState('')
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const askRef = useRef<HTMLTextAreaElement>(null)
  const assistantCloseRef = useRef<HTMLButtonElement>(null)
  const assistantTriggerRef = useRef<HTMLButtonElement>(null)
  const assistantPanelRef = useRef<HTMLElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const step = steps[session.stepIndex]
  const durationMinutes = step?.durationMinutes ?? 0
  const timer = step ? session.timers[step.id] : undefined
  const remaining = secondsLeft(timer, durationMinutes, now)
  const timerRunning = Boolean(timer?.endsAt && remaining > 0)
  const timerFinished = Boolean(timer && remaining === 0)
  const hasStepIngredients = steps.some((item) => (item.ingredientUses?.length ?? 0) > 0)
  const activeTimer = Object.values(session.timers).some((item) => item.endsAt !== null && item.endsAt > now)

  useEffect(() => {
    try { sessionStorage.setItem(sessionKey(recipe), JSON.stringify(session)) } catch { /* Lưu tiến độ là tuỳ chọn. */ }
  }, [recipe, session])

  useEffect(() => {
    if (!activeTimer) return
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    const refresh = () => setNow(Date.now())
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [activeTimer])

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const oldOverflow = document.body.style.overflow
    const root = document.getElementById('root')
    const wasInert = root?.inert ?? false
    document.body.style.overflow = 'hidden'
    if (root) root.inert = true
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = oldOverflow
      if (root) root.inert = wasInert
      opener?.focus()
    }
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (assistantOpen) {
        if (event.key === 'Escape') { event.preventDefault(); setAssistantOpen(false); return }
        if (event.key !== 'Tab') return
        const controls = assistantPanelRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled)')
        if (!controls?.length) return
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
        return
      }
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return }
      if (event.key !== 'Tab') return
      const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), summary, a[href]')
      if (!controls?.length) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose, assistantOpen])

  useEffect(() => {
    if (assistantOpen) assistantCloseRef.current?.focus()
    else if (assistantTriggerRef.current && document.activeElement === document.body) assistantTriggerRef.current.focus()
  }, [assistantOpen])

  useEffect(() => { chatEndRef.current?.scrollIntoView({ block: 'nearest' }) }, [chat, asking])

  async function ask(question: string) {
    const text = question.trim()
    if (!text || asking || !step) return
    const previous = chat.slice(-6)
    const stepNumber = step.stepNumber
    setAsking(true)
    setAskError('')
    setDraft('')
    setChat((items) => [...items, { role: 'user', content: text }])
    try {
      const result = await recipeApi.askCooking(recipe.id, { stepNumber, servings: recipe.servings, question: text, history: previous })
      setChat((items) => [...items, { role: 'assistant', content: result.answer }])
    } catch (error) {
      setAskError(error instanceof Error ? error.message : 'Chưa hỏi được AI. Vui lòng thử lại.')
      setDraft(text)
      setChat((items) => items.slice(0, -1))
    } finally {
      setAsking(false)
    }
  }

  function startTimer() {
    if (!step || durationMinutes <= 0) return
    const currentTime = Date.now()
    const seconds = secondsLeft(session.timers[step.id], durationMinutes, currentTime) || durationMinutes * 60
    setNow(currentTime)
    setSession((previous) => ({ ...previous, timers: { ...previous.timers, [step.id]: { remainingSeconds: seconds, endsAt: currentTime + seconds * 1000 } } }))
  }

  function pauseTimer() {
    if (!step) return
    const currentTime = Date.now()
    const seconds = secondsLeft(session.timers[step.id], durationMinutes, currentTime)
    setNow(currentTime)
    setSession((previous) => ({ ...previous, timers: { ...previous.timers, [step.id]: { remainingSeconds: seconds, endsAt: null } } }))
  }

  function resetTimer() {
    if (!step) return
    setSession((previous) => ({ ...previous, timers: { ...previous.timers, [step.id]: { remainingSeconds: durationMinutes * 60, endsAt: null } } }))
  }

  function changeStep(next: number) {
    setSession((previous) => ({ ...previous, stepIndex: Math.max(0, Math.min(steps.length - 1, next)) }))
  }

  function finish() {
    try { sessionStorage.removeItem(sessionKey(recipe)) } catch { /* Không có dữ liệu để xoá. */ }
    onFinish()
  }

  function applyAdjustment(result: RecipeAdjustmentResult) {
    const mapped = result.steps.map((item, index) => ({
      id: steps.find((step) => step.stepNumber === item.stepNumber)?.id ?? 900000 + index,
      stepNumber: item.stepNumber,
      instruction: item.instruction,
      durationMinutes: item.durationMinutes,
      ingredientUses: item.ingredientUses,
      completionCue: item.completionCue,
    }))
    setAdjustedSteps(mapped)
    setAdjustmentOpen(false)
    setSession((previous) => ({ ...previous, stepIndex: Math.min(previous.stepIndex, mapped.length - 1) }))
  }

  if (!step) return null

  return createPortal(
    <div className="cooking-backdrop">
      <section className="cooking-mode" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="cooking-topbar">
          <div><span className="cooking-eyebrow">ĐANG NẤU</span><h2 id={titleId}>{recipe.title}</h2></div>
          <button ref={closeRef} type="button" aria-label="Đóng chế độ nấu" onClick={onClose}><CloseIcon width={20} height={20} aria-hidden="true" /></button>
        </header>

        <div className="cooking-progress" role="progressbar" aria-label="Tiến độ hướng dẫn" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={session.stepIndex + 1}>
          {steps.map((item, index) => <span key={item.id} data-state={index < session.stepIndex ? 'done' : index === session.stepIndex ? 'current' : 'upcoming'} />)}
        </div>

        <div className="cooking-scroll">
          <div className="cooking-step-label">BƯỚC {session.stepIndex + 1} / {steps.length}</div>
          <div className="cooking-step-card">
            <span className="cooking-step-number" aria-hidden="true">{String(session.stepIndex + 1).padStart(2, '0')}</span>
            <p>{step.instruction}</p>
          </div>
          <div className="cooking-ai-actions"><button ref={assistantTriggerRef} className="cooking-ask-trigger" type="button" onClick={() => setAssistantOpen(true)}><span aria-hidden="true">✦</span><span>Hỏi AI về bước này</span><span aria-hidden="true">→</span></button><button className="cooking-adjust-trigger" type="button" onClick={() => setAdjustmentOpen(true)}><span aria-hidden="true">↗</span><span>Điều chỉnh công thức</span></button><button className="cooking-photo-trigger" type="button" onClick={() => setStepPhotoOpen(true)}><span aria-hidden="true">▣</span><span>Kiểm tra món bằng ảnh</span></button></div>

          <section className="cooking-section" aria-label="Nguyên liệu trong bước">
            <h3>Nguyên liệu cho bước này</h3>
            {step.ingredientUses?.length ? (
              <ul className="cooking-ingredients">{step.ingredientUses.map((item, index) => <li key={`${item.name}-${index}`}><span>{item.name}</span><strong>{formatQuantity(item.quantity)} {item.unit}</strong></li>)}</ul>
            ) : hasStepIngredients ? <p className="cooking-muted">Bước này không thêm nguyên liệu mới.</p> : (
              <>
                <p className="cooking-muted">Công thức này chưa có định lượng riêng cho từng bước.</p>
                <details className="cooking-total-ingredients"><summary>Xem định lượng cả món</summary><ul>{recipe.ingredients.map((item) => <li key={item.id}>{item.name}: {formatQuantity(item.quantity)} {item.unit ?? ''}</li>)}</ul></details>
              </>
            )}
          </section>

          <section className="cooking-cue" aria-label="Dấu hiệu hoàn thành bước">
            <span className="cooking-cue-icon" aria-hidden="true">✓</span>
            <div><h3>Dấu hiệu hoàn thành</h3><p>{step.completionCue || 'Công thức này chưa có dấu hiệu riêng cho bước này; kiểm tra kỹ hướng dẫn trước khi chuyển bước.'}</p></div>
          </section>

          <section className="cooking-timer" aria-label="Đồng hồ bước nấu">
            <div><h3>Thời gian bước này</h3><p>{durationMinutes > 0 ? `Gợi ý ${durationMinutes} phút` : 'Chưa có thời gian gợi ý'}</p></div>
            {durationMinutes > 0 && <>
              <strong className="cooking-clock" aria-label={`Còn ${Math.floor(remaining / 60)} phút ${remaining % 60} giây`}>{clockLabel(remaining)}</strong>
              <div className="cooking-timer-actions">
                <button type="button" onClick={timerRunning ? pauseTimer : startTimer}>{timerRunning ? 'Tạm dừng' : timerFinished ? 'Chạy lại' : 'Bắt đầu'}</button>
                <button type="button" onClick={resetTimer} disabled={!timer}>Đặt lại</button>
              </div>
              {timerFinished && <p className="cooking-timer-done" role="status">Đã hết giờ. Hãy kiểm tra dấu hiệu hoàn thành trước khi sang bước tiếp theo.</p>}
            </>}
          </section>
        </div>

        <footer className="cooking-footer">
          <button type="button" className="cooking-previous" disabled={session.stepIndex === 0} onClick={() => changeStep(session.stepIndex - 1)}>Bước trước</button>
          <button type="button" className="cooking-next" onClick={session.stepIndex === steps.length - 1 ? finish : () => changeStep(session.stepIndex + 1)}>{session.stepIndex === steps.length - 1 ? 'Kết thúc hướng dẫn' : 'Xong bước này →'}</button>
        </footer>
        {assistantOpen && <div className="cooking-assistant-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setAssistantOpen(false) }}>
          <section className="cooking-assistant" ref={assistantPanelRef} role="dialog" aria-modal="true" aria-label="Hỏi AI khi nấu">
            <header className="cooking-assistant-header"><div><span>✦ TRỢ LÝ NẤU ĂN</span><h3>Hỏi về bước {step.stepNumber}</h3><p>AI biết công thức {recipe.servings} khẩu phần và nguyên liệu đang có trong tủ.</p></div><button ref={assistantCloseRef} type="button" onClick={() => setAssistantOpen(false)} aria-label="Đóng trợ lý"><CloseIcon width={18} height={18} aria-hidden="true" /></button></header>
            <div className="cooking-assistant-messages" aria-live="polite">
              {chat.length === 0 && <div className="cooking-assistant-intro"><strong>Bạn đang vướng ở đâu?</strong><p>Hỏi về nguyên liệu thay thế, cách nêm nếm hoặc dấu hiệu hoàn thành bước này.</p><div className="cooking-assistant-suggestions"><button type="button" onClick={() => { setDraft('Không có nguyên liệu ở bước này thì thay bằng gì?'); askRef.current?.focus() }}>Thiếu nguyên liệu</button><button type="button" onClick={() => { setDraft('Làm sao biết bước này đã đạt?'); askRef.current?.focus() }}>Đã đạt chưa?</button></div></div>}
              {chat.map((item, index) => <div key={index} className={`cooking-assistant-message cooking-assistant-message--${item.role}`}><span>{item.role === 'assistant' ? 'AI' : 'Bạn'}</span><p>{item.content}</p></div>)}
              {asking && <p className="cooking-assistant-thinking" role="status">AI đang xem bước nấu và tủ đồ của bạn…</p>}
              <div ref={chatEndRef} />
            </div>
            <form className="cooking-assistant-form" onSubmit={(event) => { event.preventDefault(); void ask(draft) }}>
              {askError && <p className="cooking-assistant-error" role="alert">{askError}</p>}
              <label htmlFor="cooking-assistant-question">Câu hỏi của bạn</label><div><textarea ref={askRef} id="cooking-assistant-question" rows={2} maxLength={500} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void ask(draft) } }} placeholder="Ví dụ: Sốt bị mặn thì xử lý sao?" /><button type="submit" disabled={!draft.trim() || asking} aria-label="Gửi câu hỏi">↑</button></div>
            </form>
          </section>
        </div>}
        {adjustmentOpen && <RecipeAdjustmentSheet recipe={activeRecipe} onClose={() => setAdjustmentOpen(false)} onApply={applyAdjustment} />}
        {stepPhotoOpen && <RecipeStepPhotoSheet recipe={activeRecipe} stepNumber={step.stepNumber} onClose={() => setStepPhotoOpen(false)} />}
      </section>
    </div>,
    document.body,
  )
}
