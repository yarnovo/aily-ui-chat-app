/**
 * AuthContext · cookie-based · 启动 ping /api/auth/me 同步用户态.
 *
 * 真简化 (砍 OIDC PKCE · 砍 jwt-localStorage · 真 cookie *.agentaily.com 共享):
 *   - 后端 /api/auth/* 真 set HttpOnly cookie · 前端 fetch credentials: 'include'
 *   - 启动 fetch /api/auth/me · 200 → authed · 401 → unauthed
 *   - 不存 jwt 不读 localStorage · cookie 自带
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { me as apiMe } from '../api/auth'

export interface AuthUser {
  id: string
  phone: string | null
  display_name: string
  avatar_url?: string | null
}

type Status = 'loading' | 'authed' | 'unauthed'

export interface AuthState {
  status: Status
  user: AuthUser | null
  /** verifyCode 成功后调 · 真切 authed */
  setAuthed: (user: AuthUser) => void
  /** 退出 · 真切 unauthed (调用方再清后端 cookie 自负) */
  setUnauthed: () => void
  /** 重新拉 /api/auth/me */
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading')
  const [user, setUser] = useState<AuthUser | null>(null)

  const refresh = async () => {
    try {
      const r = await apiMe()
      if (r.ok) {
        const body = (await r.json()) as { user: AuthUser }
        setUser(body.user)
        setStatus('authed')
      } else {
        setUser(null)
        setStatus('unauthed')
      }
    } catch {
      setUser(null)
      setStatus('unauthed')
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  const setAuthed = (u: AuthUser) => {
    setUser(u)
    setStatus('authed')
  }
  const setUnauthed = () => {
    setUser(null)
    setStatus('unauthed')
  }

  return (
    <AuthContext.Provider value={{ status, user, setAuthed, setUnauthed, refresh }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth · 必须在 <AuthProvider> 内调用')
  return ctx
}
