import { useEffect, useRef, useState } from 'react'
import { recipeApi, type FoodChatTurn } from '@/features/recipes/api/recipeApi'
import { CloseIcon } from './Icons'
import './FoodChatWidget.css'

const prompts = ['Gợi ý món tối nhẹ bụng', 'Không có trứng thì thay bằng gì?', 'Mẹo bảo quản rau xanh']

export function FoodChatWidget() {
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<FoodChatTurn[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (open) inputRef.current?.focus() }, [open])
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [turns, busy])
  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])

  function close() {
    setOpen(false)
    window.setTimeout(() => launcherRef.current?.focus(), 0)
  }

  async function send(text = message) {
    const content = text.trim()
    if (!content || busy) return
    const history = turns.slice(-10)
    setTurns((current) => [...current, { role: 'user', content }])
    setMessage(''); setError(''); setBusy(true)
    try {
      const result = await recipeApi.foodChat(content, history)
      setTurns((current) => [...current, { role: 'assistant', content: result.answer }])
    } catch (cause) {
      setTurns((current) => current.slice(0, -1))
      setMessage(content)
      setError(cause instanceof Error ? cause.message : 'Chưa gửi được tin nhắn. Thử lại nhé.')
    } finally { setBusy(false) }
  }

  return <>
    {!open && <button ref={launcherRef} className="food-chat-fab" type="button" aria-label="Mở trợ lý ẩm thực" onClick={() => setOpen(true)}><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/></svg><span>Hỏi Bếp Nhỏ</span></button>}
    {open && <div className="food-chat-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}><section className="food-chat-panel" role="dialog" aria-modal="true" aria-labelledby="food-chat-title"><header><div className="food-chat-avatar" aria-hidden="true">B</div><div><h2 id="food-chat-title">Bếp Nhỏ</h2><p>Trợ lý ẩm thực NutriScan</p></div><button type="button" aria-label="Đóng chat" onClick={close}><CloseIcon width={20} height={20}/></button></header><div className="food-chat-messages" aria-live="polite">{turns.length === 0 ? <div className="food-chat-welcome"><strong>Hôm nay mình giúp gì cho bạn?</strong><p>Hỏi về món ăn, cách nấu, thay nguyên liệu hoặc bảo quản thực phẩm.</p><div>{prompts.map((prompt) => <button type="button" key={prompt} onClick={() => void send(prompt)}>{prompt}</button>)}</div></div> : turns.map((turn, index) => <article key={index} className={`food-chat-bubble food-chat-${turn.role}`}><p>{turn.content}</p></article>)}{busy && <p className="food-chat-thinking" role="status">Bếp Nhỏ đang nghĩ…</p>}<div ref={endRef}/></div><form className="food-chat-form" onSubmit={(event) => { event.preventDefault(); void send() }}>{error && <p role="alert">{error}</p>}<label className="sr-only" htmlFor="food-chat-input">Tin nhắn cho Bếp Nhỏ</label><textarea id="food-chat-input" ref={inputRef} rows={1} maxLength={800} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Hỏi Bếp Nhỏ điều gì…" onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send() } }} /><button type="submit" disabled={!message.trim() || busy} aria-label="Gửi tin nhắn">↑</button></form></section></div>}
  </>
}
