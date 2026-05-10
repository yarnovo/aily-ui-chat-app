/**
 * ChatPage · 单 agent 对话页 · 接 @aily-ui/core (Avatar / ChatLayout / ChatBubble / ChatInput / TypingIndicator).
 *
 * 行为:
 *  - sessionStorage 持久 session_id (跨刷新续上)
 *  - url ?s=<sid> 同步 (分享 / 调试)
 *  - 头部"返回"按钮 → /home · "重开"按钮 → 清 session + 生新 sid
 *  - chat api 真 SSE (mock · Phase 2.5 切 daemon)
 *
 * 路由参数: :slug (xiaoxi / interviewer / ...)
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Avatar, ChatLayout, ChatBubble, ChatInput, TypingIndicator } from '@aily-ui/core'
import { useAuth } from '../../auth/AuthContext'
import { chat } from '../../api/chat'

interface Msg {
  role: 'user' | 'assistant'
  content: string
}

const SESSION_QS = 's'

const AGENT_META: Record<string, { name: string; intro: string }> = {
  xiaoxi: {
    name: '阿空小喜',
    intro: '你好 · 我是小喜。\n你想找对象吗？跟我聊聊你 · 我帮你看看。',
  },
  interviewer: {
    name: '阿空小问',
    intro: '你好 · 我是阿空小问。\n我想花 30 分钟跟你聊聊你最近的烦恼。',
  },
}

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

export function ChatPage() {
  const { slug = 'xiaoxi' } = useParams<{ slug: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()

  const meta = AGENT_META[slug] ?? { name: slug, intro: `你好 · 我是 ${slug}。` }

  const intro: Msg = useMemo(
    () => ({ role: 'assistant', content: meta.intro }),
    [meta.intro],
  )

  const [sessionId, setSessionId] = useState<string>(() => ensureSessionId(slug))
  const [history, setHistory] = useState<Msg[]>([intro])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  // slug 切换 · 真 reset
  useEffect(() => {
    setSessionId(ensureSessionId(slug))
    setHistory([{ role: 'assistant', content: meta.intro }])
    setDraft('')
  }, [slug, meta.intro])

  const send = async (text: string) => {
    if (!text.trim() || sending) return
    setSending(true)
    setHistory((cur) => [...cur, { role: 'user', content: text }, { role: 'assistant', content: '' }])
    setDraft('')
    try {
      let acc = ''
      const r = await chat({
        slug,
        sessionId,
        userMessage: text,
        onChunk: (ev) => {
          if (ev.type === 'delta' && ev.text) {
            acc += ev.text
            setHistory((cur) => {
              const out = [...cur]
              out[out.length - 1] = { role: 'assistant', content: acc }
              return out
            })
          }
        },
      })
      const final = (r.final_text || acc || '').trim() || '...'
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
      sessionStorage.setItem(`${slug}_session`, sid)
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

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.classList.add('no-body-scroll')
      return () => document.body.classList.remove('no-body-scroll')
    }
    return
  }, [])

  const sessionShort = useMemo(() => sessionId.slice(0, 8), [sessionId])
  const userShort = useMemo(() => (user?.id ? user.id.slice(0, 8) : '...'), [user])

  const header = (
    <header data-testid="chat-header" className="ak-chat-header">
      <Avatar name={meta.name} size="sm" />
      <div className="ak-chat-header__info">
        <div className="ak-chat-header__name" data-testid="chat-agent-name">
          {meta.name}
        </div>
        <div className="ak-chat-header__session" data-testid="session-indicator">
          会话 {sessionShort} · U {userShort}
        </div>
      </div>
      <button
        data-testid="back-btn"
        onClick={() => navigate('/home')}
        aria-label="返回"
        className="ak-chat-header__btn"
      >
        ←
      </button>
      <button
        data-testid="restart-btn"
        onClick={restart}
        aria-label="重新开始"
        disabled={sending}
        className="ak-chat-header__btn"
      >
        重开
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
        placeholder={`跟${meta.name}聊聊...`}
      />
    </div>
  )

  return (
    <div className="ak-app-stage">
      <div className="ak-chat-page">
        <ChatLayout
          header={header}
          footer={footer}
          scrollKey={history.length + (sending ? 1 : 0)}
        >
          <div className="ak-chat-history" data-testid="chat-history">
            {history.map((m, i) => (
              <div key={i} data-testid={`bubble-${i}`}>
                <ChatBubble role={m.role} content={m.content} />
              </div>
            ))}
            {sending && (
              <div className="ak-chat-typing">
                <TypingIndicator inBubble />
              </div>
            )}
          </div>
        </ChatLayout>
      </div>
    </div>
  )
}

export default ChatPage
