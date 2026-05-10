/**
 * AuthGate · 路由级 guard · 没登录跳 /login · 加载中渲 loading.
 *
 * 不在此处包 AuthProvider · App 顶层包一次.
 */
import { type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

export function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="ak-app-stage">
        <div className="ak-loading" data-testid="auth-loading">
          加载中...
        </div>
      </div>
    )
  }

  if (status === 'unauthed') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <>{children}</>
}
