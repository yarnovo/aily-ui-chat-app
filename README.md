# @aily-ui/chat-app

> ← 回 [aily-ui design system](https://yarnovo.github.io/aily-ui-core/) 总站

阿空 chat web app lib · OTP 手机号登录 + AuthGuard + ChatRoom 一体化 · 给所有 agent (xiaoxi / interviewer / 后续) 5 行 import 用。

## Demo

[GitHub Pages 演示](https://yarnovo.github.io/aily-ui-chat-app/) (stub agent api · 真展示 UI)

## 适用场景

每个 agent 仓的 H5 前端 (`<product>-app`) 长得几乎一模一样:

- 强制 OTP 手机号登录 (`/api/auth/send-code` + `/api/auth/verify-code`)
- localStorage 存 jwt + user
- AuthGuard 启动 ping `/api/auth/me` 验有效
- 单页对话 (Avatar + ChatLayout + ChatBubble + ChatInput + TypingIndicator)
- header "重开" + "退出"
- sessionStorage / `?s=` 持久化 session_id

砍 ~500 行 hand-roll · 5 行 ChatApp + 注入 2 个 adapter.

## 安装

```bash
npm i github:yarnovo/aily-ui-chat-app github:yarnovo/aily-ui-auth-login github:yarnovo/aily-ui-core
```

## 用法 (xiaoxi-app 真示例)

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { ChatApp } from '@aily-ui/chat-app'
import '@aily-ui/core/style.css'
import '@aily-ui/chat-app/style.css'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'https://api.xiaoxi.agentaily.com'
const AGENT_BASE = import.meta.env.VITE_AGENT_BASE_URL ?? 'https://agent.xiaoxi.agentaily.com'

const authApi = {
  sendCode: async (phone: string) => {
    const r = await fetch(`${API_BASE}/api/auth/send-code`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone }),
    })
    if (!r.ok) throw new Error(`send ${r.status}`)
    return r.json()
  },
  verifyCode: async (phone: string, code: string) => {
    const r = await fetch(`${API_BASE}/api/auth/verify-code`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone, code }),
    })
    if (!r.ok) throw new Error(`verify ${r.status}`)
    return r.json()
  },
  fetchMe: async (jwt: string) => {
    const r = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { authorization: `Bearer ${jwt}` },
    })
    if (!r.ok) throw new Error(`me ${r.status}`)
    return r.json()
  },
}

const agentApi = {
  run: async ({ sessionId, userMessage, jwt }: any) => {
    const r = await fetch(`${AGENT_BASE}/agent/run`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(jwt ? { authorization: `Bearer ${jwt}` } : {}),
      },
      body: JSON.stringify({ sessionId, userMessage }),
    })
    if (!r.ok) throw new Error(`run ${r.status}`)
    return r.json()
  },
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <ChatApp
    agentSlug="xiaoxi"
    agentName="小喜"
    authApi={authApi}
    agentApi={agentApi}
    introMessage="你好 · 我是小喜。\n你想找对象吗？跟我聊聊你 · 我帮你看看。"
  />,
)
```

## API

### `<ChatApp>` props

| Prop | Type | Default | 说明 |
|---|---|---|---|
| `agentSlug` | `string` | required | 例 `'xiaoxi'` · 用作 localStorage / sessionStorage key 前缀 |
| `agentName` | `string` | required | header + login title 文字 (例 `'小喜'`) |
| `authApi` | `AuthApiAdapter` | required | `{sendCode, verifyCode, fetchMe?}` |
| `agentApi` | `AgentApiAdapter` | required | `{run}` 真发一轮 |
| `introMessage` | `string` | `'你好 · 我是<agentName>。'` | assistant 第一句 |
| `brand` | `{avatarName?, subtitle?}` | — | 可选 brand |
| `forceLoggedOut` | `boolean` | `false` | e2e 调试用 · 强制清登录态 |

### `AuthApiAdapter`

```ts
{
  sendCode: (phone: string) => Promise<{ ok?: boolean; debug_code?: string | null }>
  verifyCode: (phone: string, code: string) => Promise<{ jwt?: string; token?: string; user?: AuthUser }>
  fetchMe?: (jwt: string) => Promise<{ user: AuthUser }>   // 不接 → 跳 ping me
}
```

### `AgentApiAdapter`

```ts
{
  run: (params: {
    sessionId: string
    userMessage: string
    userId?: string | null
    jwt?: string | null
    onChunk?: (delta: string) => void   // SSE 流场景 (interviewer)
  }) => Promise<{ final_text: string }>
}
```

### sendCode 错友好文案 (老板 5-10 DEFECT-001 三期)

prod 撞阿里云 dysmsapi 业务限流时 · 后端真返 `{"detail":"SMS 网关错误: isv.BUSINESS_LIMIT_CONTROL"}` HTTP 502。
默认 `alert("send_code 502")` 老板看不懂。

调用方 `sendCode` adapter 真抛 `SendCodeError` 真带 status+detail · LoginPage 内部 catch + `formatSendError` 真翻译 isv code → 友好中文 (`发送太频繁 · 1 小时最多 5 条 ...`)。

```ts
import { SendCodeError } from '@aily-ui/chat-app'

const authApi = {
  sendCode: async (phone: string) => {
    const r = await fetch(`${API_BASE}/api/auth/send_code`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone }),
    })
    if (!r.ok) {
      const body = await r.json().catch(() => ({}))
      const retryAfterStr = r.headers.get('Retry-After')
      throw new SendCodeError(
        r.status,
        body.detail,
        retryAfterStr ? Number(retryAfterStr) : undefined,
      )
    }
    return r.json()
  },
  // ...
}
```

也可直接用纯函数:
```ts
import { formatSendError } from '@aily-ui/chat-app'
formatSendError(502, 'isv.BUSINESS_LIMIT_CONTROL')
// → '发送太频繁 · 1 小时最多 5 条 · 1 天最多 10 条 · 等等再试'
```

支持的 isv code (`ISV_ERROR_MAP`): `BUSINESS_LIMIT_CONTROL` · `MOBILE_NUMBER_ILLEGAL` · `SMS_SIGNATURE_ILLEGAL` · `SMS_TEMPLATE_ILLEGAL` · `AMOUNT_NOT_ENOUGH` · `OUT_OF_SERVICE` · `DAY_LIMIT_CONTROL` · `BLACK_KEY_CONTROL_LIMIT` · `MOBILE_COUNT_OVER_LIMIT`。
未知 isv code 不吞错 · fallback 显原 detail。

## UAT 测试用例 (老板手机自跑)

> 起新 agent 仓接 lib 后 · 老板手机访问 `https://m.<product>.agentaily.com` 真验:

1. **未登录态** · 看到登录页 (`<agentName>` 标题 + 手机号输入框)。
2. **OTP 发送** · 输 11 位手机号点"发验证码"· 收到短信 (debug 模式直显)。
3. **登录成功** · 输验证码 · 跳到对话页 · 看到 intro 消息。
4. **对话** · 输 "你好" · 看到 typing 动画 + assistant 回复。
5. **重开** · 点"重开" · 历史清空 · session_id 变。
6. **退出** · 点"退出" · 回到登录页 · localStorage 清掉。
7. **刷新续上** · 登录后刷新 · 不重新登 (jwt 在 localStorage)。
8. **暗色** · 系统切暗色 · UI 跟着切。

## 设计原则

- **OTP 不是 OIDC** · xiaoxi/interviewer 真线上是 OTP + JWT · 不引 `oidc-client-ts` (lib 砍 50KB)
- **adapter 注入** · `authApi` / `agentApi` 由调用方自实现 · lib 不写死 endpoint · 不写死 fetch shape
- **slug-scoped storage** · `<slug>_jwt` / `<slug>_auth_user` · 多 agent 同浏览器互不干扰
- **var(--ak-\*) only** · 不 hardcode 色 · 接 `@aily-ui/tokens` 暗色自动跟随

## 开发

```bash
npm install
npm test          # vitest run
npm run typecheck # tsc --noEmit
```

## License

UNLICENSED · 阿空内部.
