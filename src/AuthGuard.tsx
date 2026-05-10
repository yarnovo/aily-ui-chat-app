/**
 * AuthGuard · 没 jwt 渲 LoginPage · 有 jwt (option) ping fetchMe 验有效.
 *
 * 状态机:
 *   loading → authed (children) | unauthed (LoginPage)
 *
 * fetchMe 失败 (401 / 网络) 视同未登录 · 清本地 jwt 走登录.
 * 不接 fetchMe 时 (interviewer 后端没 /me) · 有 jwt 即视为 authed.
 */

import { useEffect, useState, type ReactNode } from 'react'
import type { AuthApiAdapter } from './types'
import { type AuthStore, getJwt, getUser, login, logout } from './auth'
import { LoginPage } from './LoginPage'

type Status = 'loading' | 'authed' | 'unauthed'

export interface AuthGuardProps {
  store: AuthStore
  agentName: string
  subtitle?: string
  authApi: AuthApiAdapter
  forceLoggedOut?: boolean
  children: ReactNode
  onError?: (msg: string) => void
}

export function AuthGuard({
  store,
  agentName,
  subtitle,
  authApi,
  forceLoggedOut,
  children,
  onError,
}: AuthGuardProps) {
  const [status, setStatus] = useState<Status>(() => {
    if (forceLoggedOut) return 'unauthed'
    return 'loading'
  })

  useEffect(() => {
    if (forceLoggedOut) {
      logout(store)
      setStatus('unauthed')
      return
    }
    const jwt = getJwt(store)
    const cachedUser = getUser(store)
    if (!jwt) {
      setStatus('unauthed')
      return
    }
    // 没接 fetchMe · 有 jwt 直接 authed (interviewer 这条线)
    if (!authApi.fetchMe) {
      setStatus('authed')
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const r = await authApi.fetchMe!(jwt)
        if (cancelled) return
        login(store, jwt, r.user ?? cachedUser ?? undefined)
        setStatus('authed')
      } catch {
        if (cancelled) return
        logout(store)
        setStatus('unauthed')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [store, authApi, forceLoggedOut])

  if (status === 'loading') {
    return (
      <div
        data-testid="auth-loading"
        className="ak-chat-app-loading"
      >
        加载中...
      </div>
    )
  }

  if (status === 'unauthed') {
    return (
      <LoginPage
        store={store}
        agentName={agentName}
        subtitle={subtitle}
        authApi={authApi}
        onLoggedIn={() => setStatus('authed')}
        onError={onError}
      />
    )
  }

  return <>{children}</>
}

export default AuthGuard
