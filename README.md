# aily-ui-chat-app

> 回 [aily-ui design system](https://yarnovo.github.io/aily-ui-core/) 总站

阿空 chat SPA · `/login` + `/home` (N agent 列表) + `/chat/:slug` (单 agent 对话) 三页 ·
接 `@aily-ui` 组件库 · `@aily-ui/tokens` 暗色 · 部署 GitHub Pages.

## Demo

[https://yarnovo.github.io/aily-ui-chat-app/](https://yarnovo.github.io/aily-ui-chat-app/) (MOCK 模式 · 验证码 `123456` 任意手机号登)

## 路由

| 路径 | 说明 |
|---|---|
| `/login` | 手机号 + SMS 验证码 (接 platform-sso · cookie *.agentaily.com 共享) |
| `/home` | N agent 列表 (`xiaoxi` / `interviewer` 硬编码 · 用 `ConversationItem` 渲) |
| `/chat/:slug` | 单 agent 对话 · 接 agent endpoint mock SSE (Phase 2.5 切真 daemon) |

## 架构

```
src/
├── main.tsx                      React.render(StrictMode)
├── App.tsx                       BrowserRouter + AuthProvider + Routes
├── pages/
│   ├── login/LoginPage.tsx       接 @aily-ui/auth-login LoginFlow
│   ├── home/HomePage.tsx         @aily-ui/core ConversationItem 渲 agent 列表
│   └── chat/ChatPage.tsx         @aily-ui/core ChatLayout/Bubble/Input/TypingIndicator
├── auth/
│   ├── AuthContext.tsx           cookie-based · 启动 ping /api/auth/me
│   └── AuthGate.tsx              路由级 guard · unauthed 跳 /login
├── api/
│   ├── auth.ts                   sendCode / verifyCode / me / logout (MOCK 兼容)
│   └── chat.ts                   SSE 真 stream agent endpoint (MOCK chunk)
└── style.css                     用 var(--ak-*) · 不 hardcode 色
```

## 开发

```bash
npm install            # 装依赖 (.npmrc · legacy-peer-deps=true)
npm run dev            # vite dev server · http://localhost:5173/ (root base)
npm run build          # vite build → dist/ (base = /aily-ui-chat-app/)
npm run preview        # vite preview · 注意 vite preview 不 serve base 子路径
                       # 真验生产路径用 python3 -m http.server 模拟 GH Pages
npm test               # vitest run
npm run typecheck      # tsc --noEmit (源码 type check · 不 build)
```

### 环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `VITE_MOCK` | `1` (chat) / `''` (auth) | `1` = 全 mock · `0` = 真后端 |
| `VITE_SSO_API` | `https://api.sso.agentaily.com` | platform-sso endpoint |
| `VITE_AGENT_API` | `https://agent.api.agentaily.com` | agent runtime endpoint |

GH Pages CI build 时强制 `VITE_MOCK=1` · demo 真不依赖任何后端。

## 部署

`main` push → `.github/workflows/pages.yml` GHA build → publish `dist/` 到 GH Pages。
SPA 子路径 fallback: build 时 `cp dist/index.html dist/404.html` 让 react-router 任意路径都能落地。

## UAT 测试用例 (老板手机自跑)

> 访问 `https://yarnovo.github.io/aily-ui-chat-app/` 真验:

1. **登录页** · 看到"阿空"标题 + 手机号输入框
2. **OTP 发送** · 输 11 位手机号 (任意)点"发验证码"· alert 真显 `123456` (MOCK)
3. **OTP 校验** · 输 `123456` · 跳 `/home`
4. **agent 列表** · 看到阿空小喜 + 阿空小问 2 张卡
5. **进入 chat** · 点小喜 · 跳 `/chat/xiaoxi` · 看到 intro 消息
6. **对话** · 输 "你好" · 看到 typing 动画 + assistant 回复 (mock SSE chunk)
7. **重开** · 点"重开" · 历史清空 · session_id 变
8. **返回** · 点"←" · 回 `/home`
9. **退出** · `/home` 点"退出" · 回 `/login` · localStorage 清掉
10. **暗色** · 系统切暗色 · UI 跟着切

## 设计原则

- **cookie-based · 不 OIDC PKCE** · `*.agentaily.com` 顶级 cookie 共享 · `credentials: 'include'`
- **不存 jwt · 不读 localStorage** · MOCK 模式例外 (无后端)
- **var(--ak-\*) only** · 不 hardcode 色 · 接 `@aily-ui/tokens` 暗色自动跟随
- **目录即架构** · pages / auth / api 三段分离 · 不在 1 个文件铺平
- **接 aily-ui · 不 hand-roll** · LoginFlow / ConversationItem / ChatLayout / ChatBubble / ChatInput / TypingIndicator / Avatar 全 import

## License

UNLICENSED · 阿空内部
