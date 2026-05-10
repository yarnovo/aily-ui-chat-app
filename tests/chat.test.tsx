/**
 * SPA 集成 smoke test · mock @aily-ui + react-router · verify 三页路由真渲.
 *
 * 真覆盖:
 *  - / (= /home · auth loading 后) · unauthed 跳 /login
 *  - /login · 渲 LoginFlow 桩
 *  - /home · authed 渲 agent list
 *  - /chat/:slug · authed 渲 ChatPage header
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route, Navigate } from 'react-router-dom'

// mock @aily-ui/auth-login · 暴露 LoginFlow 简易桩
vi.mock('@aily-ui/auth-login', () => ({
  LoginFlow: ({ title }: { title: string }) => (
    <div data-testid="login-flow">login:{title}</div>
  ),
}))

// mock @aily-ui/core (chat 组件)
vi.mock('@aily-ui/core', () => ({
  Avatar: ({ name }: { name: string }) => <div data-testid="avatar">{name}</div>,
  ChatLayout: ({
    header,
    footer,
    children,
  }: {
    header: React.ReactNode
    footer: React.ReactNode
    children: React.ReactNode
  }) => (
    <div data-testid="chat-layout">
      {header}
      <div>{children}</div>
      {footer}
    </div>
  ),
  ChatBubble: ({ role, content }: { role: string; content: string }) => (
    <div data-testid={`bubble-${role}`}>{content}</div>
  ),
  ChatInput: ({ placeholder }: { placeholder: string }) => (
    <input data-testid="chat-input-real" placeholder={placeholder} />
  ),
  TypingIndicator: () => <div data-testid="typing">typing</div>,
  ConversationItem: ({ name, lastMessage, onPress }: { name: string; lastMessage: string; onPress?: () => void }) => (
    <div data-testid={`conv-${name}`} onClick={onPress}>
      {name}:{lastMessage}
    </div>
  ),
}))

// mock api · 不打真 fetch
vi.mock('../src/api/auth', () => ({
  sendCode: vi.fn().mockResolvedValue(new Response('{}', { status: 200 })),
  verifyCode: vi.fn().mockResolvedValue(new Response('{}', { status: 200 })),
  me: vi.fn(),
  logout: vi.fn().mockResolvedValue(new Response('{}', { status: 200 })),
}))

vi.mock('../src/api/chat', () => ({
  chat: vi.fn().mockResolvedValue({ final_text: 'hi back' }),
}))

import { LoginPage } from '../src/pages/login/LoginPage'
import { HomePage } from '../src/pages/home/HomePage'
import { ChatPage } from '../src/pages/chat/ChatPage'
import { AuthGate } from '../src/auth/AuthGate'
import { AuthProvider } from '../src/auth/AuthContext'
import * as authApi from '../src/api/auth'

function renderRoutes(initial: string) {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/home"
            element={
              <AuthGate>
                <HomePage />
              </AuthGate>
            }
          />
          <Route
            path="/chat/:slug"
            element={
              <AuthGate>
                <ChatPage />
              </AuthGate>
            }
          />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('aily-ui-chat-app · SPA 路由 + auth gate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('未登录 · /home 真重定向 /login', async () => {
    vi.mocked(authApi.me).mockResolvedValue(
      new Response(JSON.stringify({ detail: 'unauthed' }), { status: 401 }),
    )
    renderRoutes('/home')
    expect(await screen.findByTestId('login-flow')).toHaveTextContent('login:阿空')
  })

  it('已登录 · /home 真渲 agent 列表', async () => {
    vi.mocked(authApi.me).mockResolvedValue(
      new Response(
        JSON.stringify({ user: { id: 'u1', phone: '13800', display_name: '老板' } }),
        { status: 200 },
      ),
    )
    renderRoutes('/home')
    expect(await screen.findByTestId('home-page')).toBeInTheDocument()
    expect(screen.getByTestId('agent-xiaoxi')).toBeInTheDocument()
    expect(screen.getByTestId('agent-interviewer')).toBeInTheDocument()
    expect(screen.getByTestId('user-display')).toHaveTextContent('老板')
  })

  it('已登录 · /chat/xiaoxi 真渲 chat header (agent name)', async () => {
    vi.mocked(authApi.me).mockResolvedValue(
      new Response(
        JSON.stringify({ user: { id: 'u1', phone: null, display_name: 'A' } }),
        { status: 200 },
      ),
    )
    renderRoutes('/chat/xiaoxi')
    await waitFor(() =>
      expect(screen.getByTestId('chat-agent-name')).toHaveTextContent('阿空小喜'),
    )
    expect(screen.getByTestId('bubble-assistant')).toHaveTextContent('小喜')
  })

  it('已登录 · /chat/interviewer 真渲对应 agent intro', async () => {
    vi.mocked(authApi.me).mockResolvedValue(
      new Response(
        JSON.stringify({ user: { id: 'u1', phone: null, display_name: 'A' } }),
        { status: 200 },
      ),
    )
    renderRoutes('/chat/interviewer')
    await waitFor(() =>
      expect(screen.getByTestId('chat-agent-name')).toHaveTextContent('阿空小问'),
    )
    expect(screen.getByTestId('bubble-assistant')).toHaveTextContent('30 分钟')
  })

  it('未知路由 · 真重定向 /home → 未登录再跳 /login', async () => {
    vi.mocked(authApi.me).mockResolvedValue(
      new Response('{}', { status: 401 }),
    )
    renderRoutes('/random/path')
    expect(await screen.findByTestId('login-flow')).toBeInTheDocument()
  })
})
