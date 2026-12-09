import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { chat } from '../api/assistant'
import type { AssistantMessage } from '../api/assistant'
import { ApiError } from '../api/client'
import type { Role } from '../api/types'
import { Icon } from './ui'

interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  /** A failed request keeps its question visible but is never sent again as history. */
  failed?: boolean
}

const MAX_LENGTH = 2000
const HISTORY_LIMIT = 10
const COOLDOWN_MS = 2000

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={`${keyPrefix}-${index}`} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return <Fragment key={`${keyPrefix}-${index}`}>{part}</Fragment>
  })
}

/** Minimal markdown renderer: paragraphs, line breaks, bold, bullet and numbered lists. */
function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let paragraph: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null

  const flushParagraph = () => {
    if (paragraph.length === 0) return
    const index = blocks.length
    const content: ReactNode[] = []
    paragraph.forEach((line, lineIndex) => {
      if (lineIndex > 0) content.push(<br key={`br-${index}-${lineIndex}`} />)
      content.push(...renderInline(line, `p-${index}-${lineIndex}`))
    })
    blocks.push(<p key={`p-${index}`}>{content}</p>)
    paragraph = []
  }

  const flushList = () => {
    if (!list) return
    const index = blocks.length
    const items = list.items.map((item, itemIndex) => (
      <li key={`li-${index}-${itemIndex}`} className="pl-1">
        {renderInline(item, `li-${index}-${itemIndex}`)}
      </li>
    ))
    blocks.push(
      list.ordered ? (
        <ol key={`ol-${index}`} className="list-decimal space-y-1 pl-5">
          {items}
        </ol>
      ) : (
        <ul key={`ul-${index}`} className="list-disc space-y-1 pl-5">
          {items}
        </ul>
      ),
    )
    list = null
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line)
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line)

    if (!line.trim()) {
      flushParagraph()
      flushList()
      continue
    }
    if (bullet) {
      flushParagraph()
      if (!list || list.ordered) {
        flushList()
        list = { ordered: false, items: [] }
      }
      list.items.push(bullet[1])
      continue
    }
    if (numbered) {
      flushParagraph()
      if (!list || !list.ordered) {
        flushList()
        list = { ordered: true, items: [] }
      }
      list.items.push(numbered[1])
      continue
    }
    flushList()
    paragraph.push(line)
  }
  flushParagraph()
  flushList()

  return <div className="space-y-2">{blocks}</div>
}

function suggestionsFor(role: Role): string[] {
  const chips: string[] = []
  if (role === 'MANAGER' || role === 'DEPT_HEAD' || role === 'FINANCE') chips.push('What needs my approval?')
  if (role === 'PROCUREMENT') chips.push('Which POs are late?')
  if (role === 'FINANCE') chips.push('Show budget variance')
  if (role === 'ADMIN') chips.push('Show the dashboard summary')
  chips.push('How do I raise a requisition?')
  return chips.slice(0, 4)
}

function errorTextFor(caught: unknown): string {
  const status = caught instanceof ApiError ? caught.status : 0
  if (status === 429) return 'The assistant is busy right now. Please wait a minute and try again.'
  if (status === 503) return "The assistant isn't available right now."
  return 'Something went wrong. Please try again.'
}

export default function AssistantChat({ role, firstName }: { role: Role; firstName: string }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [cooldown, setCooldown] = useState(false)
  const [error, setError] = useState<{ text: string; messageId: number } | null>(null)

  const nextId = useRef(1)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const cooldownTimer = useRef<number | null>(null)

  const chips = suggestionsFor(role)

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, loading, error, open])

  useEffect(() => {
    return () => {
      if (cooldownTimer.current !== null) window.clearTimeout(cooldownTimer.current)
    }
  }, [])

  const grow = useCallback(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    const lineHeight = 20
    const max = lineHeight * 4 + 16
    el.style.height = `${Math.min(el.scrollHeight, max)}px`
  }, [])

  const send = useCallback(
    async (rawText: string, retryMessageId?: number) => {
      const content = rawText.trim().slice(0, MAX_LENGTH)
      if (!content || loading || cooldown) return

      setError(null)
      let messageId = retryMessageId
      if (messageId === undefined) {
        messageId = nextId.current++
        const created: ChatMessage = { id: messageId, role: 'user', content }
        setMessages((prev) => [...prev, created])
        setInput('')
        if (inputRef.current) {
          inputRef.current.style.height = 'auto'
        }
      } else {
        const retried = messageId
        setMessages((prev) => prev.map((item) => (item.id === retried ? { ...item, failed: false } : item)))
      }

      const history: AssistantMessage[] = [
        ...messages.filter((item) => !item.failed).map((item) => ({ role: item.role, content: item.content })),
        { role: 'user' as const, content },
      ].slice(-HISTORY_LIMIT)

      setLoading(true)
      try {
        const data = await chat(history)
        const reply = typeof data?.reply === 'string' && data.reply.trim() ? data.reply : 'I could not find an answer for that.'
        setMessages((prev) => [...prev, { id: nextId.current++, role: 'assistant', content: reply }])
        setCooldown(true)
        if (cooldownTimer.current !== null) window.clearTimeout(cooldownTimer.current)
        cooldownTimer.current = window.setTimeout(() => setCooldown(false), COOLDOWN_MS)
      } catch (caught) {
        const failedId = messageId
        setMessages((prev) => prev.map((item) => (item.id === failedId ? { ...item, failed: true } : item)))
        setError({ text: errorTextFor(caught), messageId: failedId })
      } finally {
        setLoading(false)
      }
    },
    [cooldown, loading, messages],
  )

  const startNewChat = () => {
    setMessages([])
    setInput('')
    setError(null)
    setCooldown(false)
    if (cooldownTimer.current !== null) window.clearTimeout(cooldownTimer.current)
    inputRef.current?.focus()
  }

  const canSend = input.trim().length > 0 && !loading && !cooldown
  const limitNear = input.length >= 1800
  const retryContent = error ? messages.find((item) => item.id === error.messageId)?.content : undefined

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Open assistant"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#10B981] to-[#047857] text-white shadow-[0_10px_24px_rgba(4,120,87,0.35)] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(4,120,87,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669]"
      >
        {open ? <Icon name="close" className="h-6 w-6" /> : <Icon name="message" className="h-6 w-6" />}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Procura Assistant"
          className="assistant-panel-enter fixed inset-0 z-50 flex flex-col overflow-hidden border border-[#E2E8F0] bg-white shadow-[0_12px_40px_rgba(15,42,61,0.18)] sm:inset-auto sm:bottom-[92px] sm:right-6 sm:h-[560px] sm:w-[380px] sm:rounded-2xl"
        >
          <div className="flex items-center gap-2.5 bg-gradient-to-r from-[#10B981] to-[#047857] px-4 py-3 text-white">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20">
              <img src="/brand/procura-icon.png" alt="" width={22} height={22} className="h-[22px] w-[22px] rounded-md" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">Procura Assistant</p>
              <p className="truncate text-[11px] text-white/85">Ask about approvals, POs, budgets</p>
            </div>
            <button
              type="button"
              onClick={startNewChat}
              aria-label="New chat"
              title="New chat"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white transition-colors duration-150 hover:bg-white/20"
            >
              <Icon name="refresh" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                buttonRef.current?.focus()
              }}
              aria-label="Close assistant"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white transition-colors duration-150 hover:bg-white/20"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          </div>

          <div
            ref={listRef}
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm text-[#0F2A3D]"
          >
            {messages.length === 0 && !loading && !error ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-[#0F2A3D]">Hi {firstName}, how can I help?</p>
                <div className="flex flex-wrap gap-2">
                  {chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void send(chip)}
                      className="rounded-full bg-[#ECFDF5] px-3 py-1.5 text-left text-[13px] font-medium text-[#047857] transition-colors duration-150 hover:bg-[#D1FAE5]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {messages.map((message) =>
              message.role === 'user' ? (
                <div key={message.id} className="flex justify-end">
                  <div
                    className={`max-w-[85%] rounded-[14px] bg-[#059669] px-3 py-2 text-sm leading-5 text-white ${
                      message.failed ? 'opacity-70' : ''
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                  </div>
                </div>
              ) : (
                <div key={message.id} className="flex justify-start">
                  <div className="max-w-[85%] rounded-[14px] bg-[#F1F5F9] px-3 py-2 text-sm leading-5 text-[#0F2A3D]">
                    <Markdown text={message.content} />
                  </div>
                </div>
              ),
            )}

            {loading ? (
              <div className="flex justify-start">
                <div className="flex items-center gap-1 rounded-[14px] bg-[#F1F5F9] px-3.5 py-3" aria-label="Assistant is typing">
                  <span className="assistant-dot h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                  <span className="assistant-dot h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                  <span className="assistant-dot h-1.5 w-1.5 rounded-full bg-[#64748B]" />
                </div>
              </div>
            ) : null}

            {error ? (
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-[14px] bg-[#FEE2E2] px-3 py-2 text-sm leading-5 text-[#B91C1C]">
                  <p className="break-words">{error.text}</p>
                  {retryContent ? (
                    <button
                      type="button"
                      onClick={() => void send(retryContent, error.messageId)}
                      disabled={loading || cooldown}
                      className="mt-1.5 rounded-lg px-2 py-1 text-[13px] font-semibold text-[#B91C1C] underline decoration-[#B91C1C]/40 underline-offset-2 transition-colors duration-150 hover:bg-[#FECACA] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Try again
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          <div className="border-t border-[#E2E8F0] px-3 pb-2.5 pt-2.5">
            <div className="flex items-end gap-2 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-2 focus-within:border-[#059669]">
              <textarea
                ref={inputRef}
                value={input}
                rows={1}
                maxLength={MAX_LENGTH}
                disabled={loading}
                onChange={(event) => {
                  setInput(event.target.value.slice(0, MAX_LENGTH))
                  grow()
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    if (!canSend) return
                    void send(input)
                  }
                }}
                placeholder="Ask Procura Assistant…"
                aria-label="Message Procura Assistant"
                className="max-h-[96px] flex-1 resize-none bg-transparent text-sm leading-5 text-[#0F2A3D] outline-none placeholder:text-[#94A3B8] disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => void send(input)}
                disabled={!canSend}
                aria-label="Send message"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#10B981] to-[#047857] text-white transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="send" className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <p className="text-xs text-[#64748B]">AI can make mistakes. Check important details.</p>
              {limitNear ? (
                <p className="shrink-0 text-xs tabular-nums text-[#64748B]">
                  {input.length}/{MAX_LENGTH}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
