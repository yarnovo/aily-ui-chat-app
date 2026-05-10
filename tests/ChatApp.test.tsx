/**
 * ChatApp · 集成测试.
 *
 * mock @aily-ui/auth-login + @aily-ui/core (peer dep 装的是 github tarball · jsdom 真渲染太重)
 * 只 verify ChatApp 自身行为:
 *  - 没 jwt → 渲 LoginPage stub
 *  - forceLoggedOut → 同上
 *  - 有 jwt 且无 fetchMe → 渲 ChatRoom (通过 testid)
 *  - 有 jwt + fetchMe 401 → 退到 LoginPage
 *  - 有 jwt + fetchMe 200 → 渲 ChatRoom
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import type { AgentApiAdapter, AuthApiAdapter } from '../src/types'

// mock @aily-ui/auth-login · 暴露 LoginFlow 简易桩 (data-testid)
vi.mock('@aily-ui/auth-login', () => ({
  LoginFlow: ({ title }: { title: string }) => (
    <div data-testid="login-flow">login:{title}</div>
  ),
}))

// mock @aily-ui/core · ChatLayout / ChatBubble / ChatInput / Avatar / TypingIndicator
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
}))

import { ChatApp } from '../src/ChatApp'

const mockAuthApi: AuthApiAdapter = {
  sendCode: vi.fn().mockResolvedValue({ ok: true, debug_code: '123456' }),
  verifyCode: vi.fn().mockResolvedValue({ jwt: 'fake-jwt', user: { id: 'u1', phone: null, display_name: 'A' } }),
}

const mockAgentApi: AgentApiAdapter = {
  run: vi.fn().mockResolvedValue({ final_text: 'hi back' }),
}

describe('ChatApp · auth gate 行为', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('没 jwt · 渲 LoginPage', () => {
    render(
      <ChatApp
        agentSlug="xiaoxi"
        agentName="小喜"
        authApi={mockAuthApi}
        agentApi={mockAgentApi}
      />,
    )
    expect(screen.getByTestId('login-flow')).toHaveTextContent('login:小喜')
  })

  it('有 jwt + 无 fetchMe · 直接 authed · 渲 ChatRoom', async () => {
    localStorage.setItem('interviewer_jwt', 'fake-jwt')
    render(
      <ChatApp
        agentSlug="interviewer"
        agentName="阿空小问"
        authApi={mockAuthApi}
        agentApi={mockAgentApi}
      />,
    )
    expect(await screen.findByTestId('chat-header')).toBeInTheDocument()
    expect(screen.getByTestId('chat-agent-name')).toHaveTextContent('阿空小问')
  })

  it('有 jwt + fetchMe 200 · 渲 ChatRoom', async () => {
    localStorage.setItem('xiaoxi_jwt', 'fake-jwt')
    const fetchMe = vi.fn().mockResolvedValue({
      user: { id: 'u1', phone: '138', display_name: 'X' },
    })
    render(
      <ChatApp
        agentSlug="xiaoxi"
        agentName="小喜"
        authApi={{ ...mockAuthApi, fetchMe }}
        agentApi={mockAgentApi}
      />,
    )
    await waitFor(() => expect(fetchMe).toHaveBeenCalledWith('fake-jwt'))
    expect(await screen.findByTestId('chat-header')).toBeInTheDocument()
  })

  it('有 jwt + fetchMe 失败 · 退到 LoginPage', async () => {
    localStorage.setItem('xiaoxi_jwt', 'bad-jwt')
    const fetchMe = vi.fn().mockRejectedValue(new Error('401'))
    render(
      <ChatApp
        agentSlug="xiaoxi"
        agentName="小喜"
        authApi={{ ...mockAuthApi, fetchMe }}
        agentApi={mockAgentApi}
      />,
    )
    expect(await screen.findByTestId('login-flow')).toBeInTheDocument()
    expect(localStorage.getItem('xiaoxi_jwt')).toBeNull()
  })

  it('forceLoggedOut · 即便有 jwt 也渲 LoginPage', () => {
    localStorage.setItem('xiaoxi_jwt', 'fake-jwt')
    render(
      <ChatApp
        agentSlug="xiaoxi"
        agentName="小喜"
        authApi={mockAuthApi}
        agentApi={mockAgentApi}
        forceLoggedOut
      />,
    )
    expect(screen.getByTestId('login-flow')).toBeInTheDocument()
    expect(localStorage.getItem('xiaoxi_jwt')).toBeNull()
  })

  it('intro message default = "你好 · 我是<agentName>"', async () => {
    localStorage.setItem('interviewer_jwt', 'jwt')
    render(
      <ChatApp
        agentSlug="interviewer"
        agentName="阿空小问"
        authApi={mockAuthApi}
        agentApi={mockAgentApi}
      />,
    )
    await screen.findByTestId('chat-header')
    expect(screen.getByTestId('bubble-assistant')).toHaveTextContent('你好 · 我是阿空小问')
  })

  it('introMessage 自定义覆盖 default', async () => {
    localStorage.setItem('interviewer_jwt', 'jwt')
    render(
      <ChatApp
        agentSlug="interviewer"
        agentName="阿空小问"
        authApi={mockAuthApi}
        agentApi={mockAgentApi}
        introMessage="真挖访谈 · 30 分钟真说"
      />,
    )
    await screen.findByTestId('chat-header')
    expect(screen.getByTestId('bubble-assistant')).toHaveTextContent('真挖访谈')
  })
})
