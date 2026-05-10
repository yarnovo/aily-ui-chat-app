/**
 * ChatApp · 主 export · N 个 agent 仓 5 行 import.
 *
 * 真现状: OTP 手机号 + JWT 登录 · 接 @aily-ui/auth-login LoginFlow + @aily-ui/core 真 chat 组件.
 * 不是 OIDC SSO (那是过去 conversations portal 的设计 · xiaoxi/interviewer 真现状是 OTP).
 *
 * 用法:
 *
 *   import { ChatApp } from '@aily-ui/chat-app'
 *   import '@aily-ui/chat-app/style.css'
 *
 *   <ChatApp
 *     agentSlug="xiaoxi"
 *     agentName="小喜"
 *     authApi={authApi}      // {sendCode, verifyCode, fetchMe?}
 *     agentApi={agentApi}    // {run}
 *   />
 */

import { useMemo } from 'react'
import type { ChatAppProps } from './types'
import { makeAuthStore } from './auth'
import { AuthGuard } from './AuthGuard'
import { ChatRoom } from './ChatRoom'

export function ChatApp({
  agentSlug,
  agentName,
  authApi,
  agentApi,
  introMessage,
  brand,
  forceLoggedOut,
}: ChatAppProps) {
  const store = useMemo(() => makeAuthStore(agentSlug), [agentSlug])

  return (
    <div className="ak-chat-app">
      <AuthGuard
        store={store}
        agentName={agentName}
        subtitle={brand?.subtitle}
        authApi={authApi}
        forceLoggedOut={forceLoggedOut}
      >
        <ChatRoom
          store={store}
          agentSlug={agentSlug}
          agentName={agentName}
          agentApi={agentApi}
          introMessage={introMessage}
          avatarName={brand?.avatarName}
        />
      </AuthGuard>
    </div>
  )
}

export default ChatApp
