/**
 * 内置 LoginPage · 接 @aily-ui/auth-login LoginFlow + 注入调用方 authApi.
 *
 * 行为:
 *  - sendCode / verifyCode 经 props.authApi
 *  - verify 成功 · 解出 jwt + user · 落 localStorage · onLoggedIn()
 *  - error toast: 无 toast 库时降级到 alert
 *
 * 老板 5-10 DEFECT-001 三期 · sendCode adapter 抛 SendCodeError 时 ·
 * 真 catch + formatSendError 真翻译 (isv.BUSINESS_LIMIT_CONTROL → 友好中文)。
 */

import { LoginFlow } from '@aily-ui/auth-login'
import type { AuthApiAdapter, VerifyCodeResponse } from './types'
import { type AuthStore, login } from './auth'
import { SendCodeError, formatSendError } from './sendError'

export interface LoginPageProps {
  store: AuthStore
  agentName: string
  subtitle?: string
  authApi: AuthApiAdapter
  onLoggedIn: () => void
  onError?: (msg: string) => void
}

function extractJwt(r: VerifyCodeResponse): string {
  return r.jwt ?? r.token ?? ''
}

export function LoginPage({
  store,
  agentName,
  subtitle,
  authApi,
  onLoggedIn,
  onError,
}: LoginPageProps) {
  return (
    <LoginFlow
      title={agentName}
      subtitle={subtitle}
      sendCode={async (phone) => {
        try {
          const r = await authApi.sendCode(phone)
          if (r.ok === false) throw new Error('发送失败')
          return { ok: r.ok ?? true, debug_code: r.debug_code ?? null }
        } catch (e) {
          // 老板 5-10 三期: SendCodeError 真带 status+detail · 真翻译友好文案
          if (e instanceof SendCodeError) {
            throw new Error(formatSendError(e.status, e.detail))
          }
          throw e
        }
      }}
      verifyCode={async (phone, code) => {
        return authApi.verifyCode(phone, code)
      }}
      onSuccess={(auth) => {
        const r = (auth ?? {}) as VerifyCodeResponse
        const jwt = extractJwt(r)
        if (!jwt) {
          const msg = '登录返回缺 jwt'
          if (onError) onError(msg)
          else if (typeof window !== 'undefined') window.alert(msg)
          return
        }
        login(store, jwt, r.user)
        onLoggedIn()
      }}
      onError={(msg) => {
        if (onError) onError(msg)
        else if (typeof window !== 'undefined') window.alert(msg)
      }}
    />
  )
}

export default LoginPage
