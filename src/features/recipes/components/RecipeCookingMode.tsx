import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from '@/shared/components/Icons'
import type { SavedRecipe } from '../types/recipe'
import { formatQuantity } from '../utils/availability'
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

export function RecipeCookingMode({ recipe, onClose }: { recipe: SavedRecipe; onClose: () => void }) {
  const steps = useMemo(() => [...recipe.steps].sort((a, b) => a.stepNumber - b.stepNumber), [recipe.steps])
  const [session, setSession] = useState<CookingSession>(() => loadSession(recipe))
  const [now, setNow] = useState(Date.now)
  const dialogRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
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
  }, [onClose])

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
    onClose()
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
      </section>
    </div>,
    document.body,
  )
}
