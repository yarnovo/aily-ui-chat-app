/**
 * platform-sso 真接 (cookie-based · 砍 OIDC PKCE).
 *
 * 真简化:
 *   - credentials: 'include' · 浏览器自动带 *.agentaily.com cookie
 *   - 不存 jwt · 不读 localStorage
 *
 * MOCK 模式 (VITE_MOCK=1 · GH Pages demo) · 真不发请求 · localStorage 模拟登录态.
 */
import type { AuthUser } from '../auth/AuthContext'

const MOCK = import.meta.env.VITE_MOCK === '1'
const SSO_API = import.meta.env.VITE_SSO_API || 'https://api.sso.agentaily.com'

const MOCK_KEY = 'aily-ui-chat-app__mock_user'

function mockUser(phone: string): AuthUser {
  return {
    id: `u_${phone.slice(-4)}`,
    phone,
    display_name: `用户 ${phone.slice(-4)}`,
    avatar_url: null,
  }
}

/** 发验证码 · 真后端 / mock 同 shape · debug_code 真显 6 位 (mock 用 "123456") */
export async function sendCode(phone: string): Promise<Response> {
  if (MOCK) {
    return new Response(JSON.stringify({ ok: true, debug_code: '123456' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  return fetch(`${SSO_API}/api/auth/send_code`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ phone }),
  })
}

/** 校验验证码 · mock 真接受 "123456" · 真后端 set-cookie 跳转走真 cookie */
export async function verifyCode(phone: string, code: string): Promise<Response> {
  if (MOCK) {
    if (code !== '123456') {
      return new Response(JSON.stringify({ detail: '验证码错' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })
    }
    const user = mockUser(phone)
    try {
      localStorage.setItem(MOCK_KEY, JSON.stringify(user))
    } catch {
      /* ignore */
    }
    return new Response(JSON.stringify({ user }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  return fetch(`${SSO_API}/api/auth/verify_code`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ phone, code }),
  })
}

/** 启动 / 刷新 ping · 真后端读 cookie 返当前用户 · mock 读 localStorage */
export async function me(): Promise<Response> {
  if (MOCK) {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(MOCK_KEY)
    } catch {
      /* ignore */
    }
    if (!raw) {
      return new Response(JSON.stringify({ detail: 'unauthed' }), {
        status: 401,
        headers: { 'content-type': 'application/json' },
      })
    }
    return new Response(JSON.stringify({ user: JSON.parse(raw) }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  return fetch(`${SSO_API}/api/auth/me`, { credentials: 'include' })
}

/** 退出 · 真后端清 cookie · mock 清 localStorage */
export async function logout(): Promise<Response> {
  if (MOCK) {
    try {
      localStorage.removeItem(MOCK_KEY)
    } catch {
      /* ignore */
    }
    return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } })
  }
  return fetch(`${SSO_API}/api/auth/logout`, { method: 'POST', credentials: 'include' })
}
