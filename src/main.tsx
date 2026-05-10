/**
 * SPA entry · React 18+ createRoot.
 *
 * 路由:
 *   /         → /home
 *   /login    → 手机号 + SMS 验证码 (接 platform-sso · cookie 共享 *.agentaily.com)
 *   /home     → N agent 列表 (硬编码 xiaoxi / interviewer)
 *   /chat/:slug → 单 agent 对话页 (mock SSE · 真切 daemon endpoint Phase 2.5)
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import '@aily-ui/core/style.css'
import './style.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
