/**
 * LoginPage · 接 @aily-ui/auth-login LoginFlow · 注入 sendCode/verifyCode adapter.
 *
 * 行为:
 *  - 已登录 (auth.status='authed') · 真直跳 /home (真避免回 /login 死循环)
 *  - sendCode / verifyCode 调 ../api/auth (cookie-based · MOCK 模式 GH Pages demo 用)
 *  - verify 成功 · 调 setAuthed(user) · navigate(from || /home)
 */
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { LoginFlow } from '@aily-ui/auth-login'
import { useAuth, type AuthUser } from '../../auth/AuthContext'
import { sendCode as apiSendCode, verifyCode as apiVerifyCode } from '../../api/auth'

const BACK_TO_INDEX = 'https://yarnovo.github.io/aily-ui-core/'

export function LoginPage() {
  const { status, setAuthed } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/home'

  useEffect(() => {
    if (status === 'authed') navigate(from, { replace: true })
  }, [status, from, navigate])

  return (
    <div className="ak-app-stage">
      <a href={BACK_TO_INDEX} className="ak-back-to-index">
        回 aily-ui 总站
      </a>
      <div className="ak-login-page" data-testid="login-page">
        <LoginFlow
          title="阿空"
          subtitle="跟阿空小喜 / 小问聊聊"
          sendCode={async (phone) => {
            const r = await apiSendCode(phone)
            if (!r.ok) throw new Error(`发送失败 · ${r.status}`)
            const body = (await r.json()) as { ok?: boolean; debug_code?: string | null }
            return { ok: body.ok ?? true, debug_code: body.debug_code ?? null }
          }}
          verifyCode={async (phone, code) => {
            const r = await apiVerifyCode(phone, code)
            if (!r.ok) {
              const body = (await r.json().catch(() => ({}))) as { detail?: string }
              throw new Error(body.detail || `校验失败 · ${r.status}`)
            }
            const body = (await r.json()) as { user: AuthUser }
            return body
          }}
          onSuccess={(auth) => {
            const user = (auth as { user?: AuthUser } | undefined)?.user
            if (!user) {
              window.alert('登录返回缺 user')
              return
            }
            setAuthed(user)
            navigate(from, { replace: true })
          }}
          onError={(msg) => {
            window.alert(msg)
          }}
        />
      </div>
    </div>
  )
}

export default LoginPage
