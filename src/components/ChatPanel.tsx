import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ChatsCircleIcon, LockSimpleIcon, PaperPlaneRightIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'
import {
  chatClosedReason,
  fetchMessages,
  markMessagesRead,
  MAX_MESSAGE_LENGTH,
  mergeMessages,
  sendMessage,
  watchChat,
} from '../lib/chat'
import { requestErrorMessage } from '../lib/requests'
import type { Message, PurchaseRequest } from '../types/database'

const manilaTime = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' })
const manilaDay = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', weekday: 'short', month: 'short', day: 'numeric' })

function dayLabel(iso: string): string {
  const day = manilaDay.format(new Date(iso))
  if (day === manilaDay.format(new Date())) return 'Today'
  if (day === manilaDay.format(new Date(Date.now() - 86400000))) return 'Yesterday'
  return day
}

type Props = { request: PurchaseRequest; userId: string | undefined; otherName: string }

// The buyer-seller chat on a request. Bodies are shown as plain text (React
// escapes them; links are not made clickable).
export default function ChatPanel({ request, userId, otherName }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)
  const closedReason = chatClosedReason(request)
  const requestId = request.id

  const load = useCallback(async () => {
    try {
      const rows = await fetchMessages(requestId)
      setMessages((current) => mergeMessages(current, rows))
      setLoadState('ready')
    } catch {
      setLoadState((state) => (state === 'ready' ? state : 'error'))
    }
  }, [requestId])

  useEffect(() => {
    const first = setTimeout(() => void load(), 0)
    const stop = watchChat(
      requestId,
      (message) => setMessages((current) => mergeMessages(current, [message])),
      () => void load(),
    )
    // Coming back to the tab after sleep or a dropped connection: catch up.
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(first)
      stop()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [requestId, load])

  // The other side's messages are marked read while the chat is on screen.
  const hasUnreadFromOther = messages.some((message) => message.sender_id !== userId && message.read_at === null)
  useEffect(() => {
    if (!hasUnreadFromOther || document.visibilityState !== 'visible') return
    markMessagesRead(requestId)
      .then(() => {
        const now = new Date().toISOString()
        setMessages((current) =>
          current.map((message) => (message.sender_id !== userId && message.read_at === null ? { ...message, read_at: now } : message)),
        )
      })
      .catch(() => undefined)
  }, [hasUnreadFromOther, requestId, userId])

  // Keep the newest message in view unless the reader scrolled up.
  useLayoutEffect(() => {
    const list = listRef.current
    if (list && stickToBottom.current) list.scrollTop = list.scrollHeight
  }, [messages])

  function onScroll() {
    const list = listRef.current
    if (list) stickToBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault()
    const body = draft.trim()
    if (!body || sending || closedReason) return
    setSending(true)
    setSendError('')
    try {
      const sent = await sendMessage(requestId, body)
      stickToBottom.current = true
      setMessages((current) => mergeMessages(current, [sent]))
      setDraft('')
    } catch (error) {
      setSendError(requestErrorMessage(error as { code?: string; message: string }))
    } finally {
      setSending(false)
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void submit()
    }
  }

  const tooLong = draft.trim().length > MAX_MESSAGE_LENGTH

  return (
    <section id="chat" className="surface scroll-mt-28 overflow-hidden rounded-2xl" aria-labelledby="chat-heading">
      <header className="flex items-center gap-3 border-b border-base-300 px-5 py-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink" aria-hidden="true">
          <ChatsCircleIcon className="size-5" weight="fill" />
        </span>
        <div className="min-w-0">
          <h2 id="chat-heading" className="text-lg leading-tight font-semibold">
            Chat
          </h2>
          <p className="truncate text-sm text-base-content/60">with {otherName}</p>
        </div>
      </header>

      <div
        ref={listRef}
        onScroll={onScroll}
        className="h-[22rem] space-y-1 overflow-y-auto overscroll-contain bg-base-200/40 px-3 py-4 sm:px-5"
        role="log"
        aria-live="polite"
        aria-label={`Messages with ${otherName}`}
      >
        {loadState === 'loading' && <p className="py-10 text-center text-sm text-base-content/60">Loading messages…</p>}
        {loadState === 'error' && (
          <div className="py-10 text-center text-sm">
            <p className="text-error">Could not load the messages.</p>
            <button type="button" className="btn mt-2 btn-ghost btn-sm" onClick={() => void load()}>
              Try again
            </button>
          </div>
        )}
        {loadState === 'ready' && messages.length === 0 && (
          <div className="grid h-full place-items-center text-center">
            <div className="max-w-64">
              <ChatsCircleIcon className="mx-auto size-10 text-base-content/25" aria-hidden="true" />
              <p className="mt-2 font-medium">{closedReason ? 'No messages' : 'Say hi and confirm the meetup'}</p>
              {!closedReason && (
                <p className="mt-1 text-sm text-base-content/60">Agree on the exact spot and how you will find each other.</p>
              )}
            </div>
          </div>
        )}
        {messages.map((message, index) => {
          const mine = message.sender_id === userId
          const previous = messages[index - 1]
          const newDay = !previous || dayLabel(previous.created_at) !== dayLabel(message.created_at)
          const grouped = !newDay && previous?.sender_id === message.sender_id
          return (
            <div key={message.id}>
              {newDay && (
                <p className="py-2 text-center text-xs font-medium text-base-content/50">{dayLabel(message.created_at)}</p>
              )}
              <div className={cn('flex', mine ? 'justify-end' : 'justify-start', !grouped && 'pt-1.5')}>
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-3.5 py-2 shadow-xs sm:max-w-[75%]',
                    mine ? 'rounded-br-md bg-primary text-primary-content' : 'rounded-bl-md border border-base-300 bg-base-100',
                  )}
                >
                  <span className="sr-only">{mine ? 'You' : otherName}: </span>
                  <p className="text-[15px] leading-snug break-words whitespace-pre-wrap">{message.body}</p>
                  <p className={cn('mt-0.5 text-right text-[11px] tabular-nums', mine ? 'text-primary-content/75' : 'text-base-content/50')}>
                    {manilaTime.format(new Date(message.created_at))}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {closedReason ? (
        <p className="flex items-center gap-2 border-t border-base-300 px-5 py-4 text-sm text-base-content/70" role="status">
          <LockSimpleIcon className="size-4 shrink-0" aria-hidden="true" />
          {closedReason}
        </p>
      ) : (
        <form onSubmit={submit} className="border-t border-base-300 p-3 sm:px-5">
          <div className="flex items-end gap-2">
            <label htmlFor="chat-input" className="sr-only">
              Message to {otherName}
            </label>
            <textarea
              id="chat-input"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value)
                if (sendError) setSendError('')
              }}
              onKeyDown={onKeyDown}
              rows={1}
              maxLength={MAX_MESSAGE_LENGTH + 200}
              placeholder="Write a message"
              aria-describedby="chat-hint"
              className="textarea field-sizing-content max-h-36 min-h-11 flex-1 resize-none rounded-2xl py-2.5 text-base md:text-sm"
            />
            <button
              type="submit"
              className="btn btn-circle shrink-0 btn-primary"
              disabled={sending || draft.trim() === '' || tooLong}
              aria-label={sending ? 'Sending' : 'Send message'}
            >
              {sending ? <span className="loading loading-sm loading-spinner" /> : <PaperPlaneRightIcon className="size-5" weight="fill" />}
            </button>
          </div>
          <p id="chat-hint" className="mt-1.5 flex justify-between gap-2 px-1 text-xs text-base-content/55">
            <span className="hidden sm:inline">Enter to send, Shift+Enter for a new line.</span>
            <span className="sm:hidden">Plain text only.</span>
            {draft.length > MAX_MESSAGE_LENGTH - 100 && (
              <span className={cn('tabular-nums', tooLong && 'font-semibold text-error')}>
                {draft.trim().length}/{MAX_MESSAGE_LENGTH}
              </span>
            )}
          </p>
          {sendError && (
            <p className="mt-1 px-1 text-sm text-error" role="alert">
              {sendError}
            </p>
          )}
        </form>
      )}
    </section>
  )
}
