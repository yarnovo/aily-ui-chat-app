/**
 * ChatRoom · 接 @aily-ui/core (Avatar / ChatLayout / ChatBubble / ChatInput / TypingIndicator).
 *
 * 行为 (xiaoxi 范式):
 *  - sessionStorage 持久 session_id (跨刷新续上)
 *  - url ?s=<sid> 同步 (分享 / 调试)
 *  - 头部"重开"按钮 → 清 session + 生新 sid
 *  - 头部"退出"按钮 → logout + reload
 *
 * 调用方注入 agentApi.run · 内部支持 sync (xiaoxi · final_text) + stream (interviewer · onChunk delta).
 */

import { useEffect, useMemo, useState } from 'react'
import { Avatar, ChatLayout, ChatBubble, ChatInput, TypingIndicator } from '@aily-ui/core'
import type { AgentApiAdapter } from './types'
import { type AuthStore, getJwt, getUser, logout } from './auth'

type Msg = { role: 'user' | 'assistant'; content: string }

export interface ChatRoomProps {
  store: AuthStore
  agentSlug: string
  agentName: string
  agentApi: AgentApiAdapter
  introMessage?: string
  /** brand */
  avatarName?: string
}

const SESSION_QS = 's'

function newSessionId(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let s = 's_'
  const rnd = new Uint8Array(12)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(rnd)
  } else {
    for (let i = 0; i < 12; i++) rnd[i] = Math.floor(Math.random() * 256)
  }
  for (let i = 0; i < 12; i++) s += alphabet[rnd[i] % alphabet.length]
  return s
}

function ensureSessionId(slug: string): string {
  if (typeof window === 'undefined') return newSessionId()
  const url = new URL(window.location.href)
  const fromUrl = url.searchParams.get(SESSION_QS)
  const sessionKey = `${slug}_session`
  const fromStorage = sessionStorage.getItem(sessionKey)
  const sid = fromUrl || fromStorage || newSessionId()
  try {
    sessionStorage.setItem(sessionKey, sid)
  } catch {
    /* 忽略 */
  }
  if (fromUrl !== sid) {
    url.searchParams.set(SESSION_QS, sid)
    window.history.replaceState({}, '', url.toString())
  }
  return sid
}

export function ChatRoom({
  store,
  agentSlug,
  agentName,
  agentApi,
  introMessage,
  avatarName,
}: ChatRoomProps) {
  const intro: Msg = useMemo(
    () => ({
      role: 'assistant',
      content: introMessage ?? `你好 · 我是${agentName}。`,
    }),
    [introMessage, agentName],
  )

  const [sessionId, setSessionId] = useState<string>(() => ensureSessionId(agentSlug))
  const [userId] = useState<string | null>(() => getUser(store)?.id ?? null)
  const [history, setHistory] = useState<Msg[]>([intro])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  const send = async (text: string) => {
    if (!text.trim() || sending) return
    setSending(true)
    const newHistory: Msg[] = [...history, { role: 'user', content: text }]
    setHistory([...newHistory, { role: 'assistant', content: '' }])
    setDraft('')
    try {
      let streamedDelta = ''
      const r = await agentApi.run({
        sessionId,
        userMessage: text,
        userId,
        jwt: getJwt(store),
        onChunk: (delta) => {
          streamedDelta += delta
          setHistory((cur) => {
            const out = [...cur]
            out[out.length - 1] = { role: 'assistant', content: streamedDelta }
            return out
          })
        },
      })
      const final = (r.final_text || streamedDelta || '').trim() || '...'
      setHistory((cur) => {
        const out = [...cur]
        out[out.length - 1] = { role: 'assistant', content: final }
        return out
      })
    } catch (e) {
      setHistory((cur) => {
        const out = [...cur]
        out[out.length - 1] = {
          role: 'assistant',
          content: `(出错了 · ${String(e instanceof Error ? e.message : e)})`,
        }
        return out
      })
    } finally {
      setSending(false)
    }
  }

  const restart = () => {
    if (sending) return
    const sid = newSessionId()
    try {
      sessionStorage.setItem(`${agentSlug}_session`, sid)
    } catch {
      /* 忽略 */
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href)
      url.searchParams.set(SESSION_QS, sid)
      window.history.replaceState({}, '', url.toString())
    }
    setSessionId(sid)
    setHistory([intro])
    setDraft('')
  }

  const onLogout = () => {
    if (sending) return
    logout(store)
    if (typeof window !== 'undefined') window.location.reload()
  }

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.add('no-body-scroll')
      return () => document.body.classList.remove('no-body-scroll')
    }
    return
  }, [])

  const sessionShort = useMemo(() => sessionId.slice(0, 8), [sessionId])
  const userShort = useMemo(() => (userId ? userId.slice(0, 8) : '...'), [userId])

  const header = (
    <header
      data-testid="chat-header"
      className="ak-chat-app-header"
    >
      <Avatar name={avatarName ?? agentName} size="sm" />
      <div className="ak-chat-app-header__info">
        <div className="ak-chat-app-header__name" data-testid="chat-agent-name">
          {agentName}
        </div>
        <div className="ak-chat-app-header__session" data-testid="session-indicator">
          会话 {sessionShort}
        </div>
        <div className="ak-chat-app-header__user" data-testid="user-indicator">
          U {userShort}
        </div>
      </div>
      <button
        data-testid="restart-btn"
        onClick={restart}
        aria-label="重新开始"
        disabled={sending}
        className="ak-chat-app-header__btn"
      >
        重开
      </button>
      <button
        data-testid="logout-btn"
        onClick={onLogout}
        aria-label="退出登录"
        disabled={sending}
        className="ak-chat-app-header__btn"
      >
        退出
      </button>
    </header>
  )

  const footer = (
    <div data-testid="chat-input">
      <ChatInput
        value={draft}
        onChange={setDraft}
        onSend={send}
        disabled={sending}
        placeholder={`跟${agentName}聊聊...`}
      />
    </div>
  )

  return (
    <div className="ak-chat-app-root">
      <ChatLayout
        header={header}
        footer={footer}
        scrollKey={history.length + (sending ? 1 : 0)}
      >
        <div className="ak-chat-app-history" data-testid="chat-history">
          {history.map((m, i) => (
            <div key={i} data-testid={`bubble-${i}`}>
              <ChatBubble role={m.role} content={m.content} />
            </div>
          ))}
          {sending && (
            <div className="ak-chat-app-typing">
              <TypingIndicator inBubble />
            </div>
          )}
        </div>
      </ChatLayout>
    </div>
  )
}

export default ChatRoom
