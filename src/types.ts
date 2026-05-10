/**
 * @aily-ui/chat-app · 公共类型
 *
 * 真现状: OTP 手机号 + JWT (xiaoxi 跟 interviewer 同款)
 * 不是 OIDC SSO · 接 @aily-ui/auth-login LoginFlow.
 */

export interface AuthUser {
  id: string
  phone: string | null
  display_name: string
  avatar_url?: string | null
}

export interface VerifyCodeResponse {
  /** 老板 5-9 拍 · xiaoxi 字段 jwt */
  jwt?: string
  /** interviewer 字段 token (兼容) */
  token?: string
  /** 用户对象 (xiaoxi 后端返) · interviewer 后端只返 token */
  user?: AuthUser
}

export interface SendCodeResponse {
  ok?: boolean
  debug_code?: string | null
}

/** AgentRun 一轮回复结果 (非 SSE · xiaoxi 后端 sync) */
export interface RunResult {
  final_text: string
  stop_reason?: string
  usage?: unknown
  session_id?: string
}

/** 调用方注入的 agent api 适配器 */
export interface AgentApiAdapter {
  /**
   * 真发一轮 · 返 RunResult (sync) 或自管 SSE 流 onChunk.
   * 实现可任选 sync (xiaoxi) 或 stream (interviewer).
   */
  run: (params: {
    sessionId: string
    userMessage: string
    userId?: string | null
    jwt?: string | null
    onChunk?: (delta: string) => void
  }) => Promise<RunResult>
}

/** 调用方注入的 auth api 适配器 */
export interface AuthApiAdapter {
  sendCode: (phone: string) => Promise<SendCodeResponse>
  verifyCode: (phone: string, code: string) => Promise<VerifyCodeResponse>
  /** option · 启动有 jwt 时验有效 (没接就跳过) */
  fetchMe?: (jwt: string) => Promise<{ user: AuthUser }>
}

export interface ChatAppBrand {
  /** Avatar name 文字 (default = agentName) */
  avatarName?: string
  /** Header subtitle (例 "找你的人") */
  subtitle?: string
}

export interface ChatAppProps {
  /** 例 'xiaoxi' / 'interviewer' · 用作 storage key 前缀 */
  agentSlug: string
  /** 例 '小喜' / '阿空小问' · header + login title */
  agentName: string
  /** auth api 适配器 (sendCode / verifyCode / fetchMe) */
  authApi: AuthApiAdapter
  /** agent api 适配器 (run) */
  agentApi: AgentApiAdapter
  /** intro 第一句 (default 通用问候) */
  introMessage?: string
  /** brand 可选定制 */
  brand?: ChatAppBrand
  /** 调试: 强制清登录态 (e2e 用) */
  forceLoggedOut?: boolean
}
