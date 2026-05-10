/**
 * agent endpoint 真接 (mock SSE) · Phase 2.5 切真 daemon.
 *
 * 真接口 (未来):
 *   POST {AGENT_API}/chat?slug=xiaoxi
 *   body: { sessionId, userMessage }
 *   返 SSE · 每 chunk { type: 'delta', text: '...' } · 最后 { type: 'done' }
 *
 * 真 mock:
 *   setTimeout 真 chunk text · 真 demo 用 · 真未来切 daemon endpoint.
 */
const MOCK = import.meta.env.VITE_MOCK !== '0' // demo 默认 mock
const AGENT_API = import.meta.env.VITE_AGENT_API || 'https://agent.api.agentaily.com'

export interface ChatChunk {
  type: 'delta' | 'done' | 'error'
  text?: string
  error?: string
}

const MOCK_REPLIES: Record<string, string[]> = {
  xiaoxi: [
    '哦 · 你周末一般干嘛 · 在家打游戏还是出门走走?',
    '听起来你性格挺安静 · 那你想找一个什么样的姑娘呢?',
    '好 · 我先记下来 · 你介意女生比你年纪小一点吗?',
    '工作忙不忙 · 加班多吗?',
    '想几年内结婚?',
  ],
  interviewer: [
    '好的 · 我先了解一下背景 · 你今年多大 · 在哪个城市?',
    '能讲讲你最近遇到的最大的烦恼吗?',
    '这个问题持续多久了?',
    '你以前是怎么处理的 · 有没有效果?',
    '如果有人能帮你解决这个问题 · 你愿意付多少钱?',
  ],
}

let mockIndex: Record<string, number> = {}

/**
 * 发一轮 chat · 真 SSE 流式 · onChunk 收每个 delta · 真返 final_text.
 *
 * mock 模式 · 真切 chunk 模拟流式打字效果.
 */
export async function chat(params: {
  slug: string
  sessionId: string
  userMessage: string
  onChunk?: (chunk: ChatChunk) => void
}): Promise<{ final_text: string }> {
  const { slug, sessionId, userMessage, onChunk } = params

  if (MOCK) {
    const replies = MOCK_REPLIES[slug] ?? MOCK_REPLIES.xiaoxi
    mockIndex[slug] = (mockIndex[slug] ?? 0) % replies.length
    const reply = replies[mockIndex[slug]]
    mockIndex[slug] += 1
    // 真切 8 字一 chunk · 真模拟 SSE
    const chunkSize = 4
    let acc = ''
    for (let i = 0; i < reply.length; i += chunkSize) {
      const piece = reply.slice(i, i + chunkSize)
      acc += piece
      onChunk?.({ type: 'delta', text: piece })
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 80))
    }
    onChunk?.({ type: 'done' })
    return { final_text: acc }
  }

  // 真 daemon 接 (Phase 2.5)
  const r = await fetch(`${AGENT_API}/chat?slug=${encodeURIComponent(slug)}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
    body: JSON.stringify({ sessionId, userMessage }),
  })
  if (!r.ok || !r.body) {
    throw new Error(`chat ${r.status}`)
  }
  const reader = r.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let final = ''
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.startsWith('data:')) continue
      const payload = line.slice(5).trim()
      if (!payload) continue
      try {
        const ev = JSON.parse(payload) as ChatChunk
        onChunk?.(ev)
        if (ev.type === 'delta' && ev.text) final += ev.text
      } catch {
        /* skip malformed */
      }
    }
  }
  return { final_text: final }
}
