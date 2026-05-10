---
id: REQ-002
title: 改造 lib → SPA · GH Pages 部署
status: in-progress
created: 2026-05-10
parent_anchor: 老板 5-10 "ui/apps/chat 这个是纯前端的单页 app 帮我改造"
related_analysis:
  - 老板 5-10 anchor (单页 app · 不要 lib export)
  - aily-ui design system 总站 5-10 SOP (右上角"回总站" link)
  - feedback_branch_env_split (单环境足够 · 静态 demo 不分 staging)
related_guards:
  - .github/workflows/test.yml (vitest + vite build)
  - .github/workflows/pages.yml (push main → GH Pages)
---

## 描述

`aily-ui-chat-app` 起仓 (5-10 ac0a196) 是 lib 形态 · `<ChatApp />` export · N agent 仓 5 行 import。
老板 5-10 拍 · 改 SPA 形态 · keep GH repo · GH Pages 部署 (`yarnovo.github.io/aily-ui-chat-app/`)。

## acceptance

- [x] `package.json` 砍 `exports` / `main` / `peerDependencies` / `publishConfig` · 加 `vite` / `react-router-dom` / `@vitejs/plugin-react` · `private: true`
- [x] `vite.config.ts` · `base = '/aily-ui-chat-app/'` (build/preview) · `'/'` (dev)
- [x] `index.html` · SPA entry 引 `/src/main.tsx`
- [x] `src/main.tsx` · React.render(StrictMode + App)
- [x] `src/App.tsx` · BrowserRouter (basename=BASE_URL) + AuthProvider + Routes (`/login` `/home` `/chat/:slug`)
- [x] `src/auth/AuthContext.tsx` + `AuthGate.tsx` · cookie-based · 砍 OIDC PKCE
- [x] `src/api/auth.ts` · sendCode / verifyCode / me / logout (MOCK 兼容 · `VITE_MOCK=1`)
- [x] `src/api/chat.ts` · SSE 真 stream · MOCK chunk 模拟 (Phase 2.5 切真 daemon)
- [x] `src/pages/login/LoginPage.tsx` · 接 `@aily-ui/auth-login` LoginFlow
- [x] `src/pages/home/HomePage.tsx` · 硬编码 N agent · 用 `@aily-ui/core` ConversationItem
- [x] `src/pages/chat/ChatPage.tsx` · 接 `@aily-ui/core` ChatLayout/Bubble/Input/TypingIndicator/Avatar
- [x] `src/style.css` · var(--ak-*) only · 不 hardcode 色
- [x] `tests/chat.test.tsx` · 5 测真过 (auth gate + 3 路由 + agent 切换)
- [x] `.github/workflows/pages.yml` · vite build → publish dist/ · 404 fallback
- [x] `README.md` · SPA 视角重写 + UAT 用例 + 环境变量
- [x] aily-ui-core README + demo · 链接改指 SPA url
- [x] vitest 5 个 pass · vite build 真过 · playwright 真验 3 页 (login + home + chat)

## 不做

- 真 platform-sso 后端真接 (后端真未起 · SCENARIO 后跟)
- agent runtime daemon 真接 (Phase 2.5 真后跟)
- e2e playwright 测试 GHA · MVP 阶段不上 (本地 verify 通)

## 时间线

- 2026-05-10 · lead 起 fix/format-send-error 撞 DEFECT-001 → REQ-001 (在 fix 分支待合)
- 2026-05-10 · 老板拍 lib→SPA 改造 → 起 refactor/lib-to-spa 分支
- 2026-05-10 · 完工 · PR 待合 main → GH Pages auto deploy
