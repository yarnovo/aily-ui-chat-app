/**
 * sendCode 错误真分类 + 友好文案翻译。
 *
 * 老板 5-10 DEFECT-001 三期: prod alert 显 `send_code 502` 老板看不懂。
 * 后端 detail 已含 `isv.<CODE>` (interviewer-api send_code 真返语义) ·
 * 前端真翻译 isv code → 用户视角中文。
 *
 * 用法 (cutover 仓 sendCode adapter 真替换):
 *
 *   sendCode: async (phone) => {
 *     const r = await fetch(`${API_BASE}/api/auth/send_code`, {...})
 *     if (!r.ok) {
 *       const body = await r.json().catch(() => ({}))
 *       throw new SendCodeError(r.status, body.detail)
 *     }
 *     return r.json()
 *   }
 *
 * LoginPage 内部真 catch SendCodeError · 调 formatSendError(status, detail) ·
 * 真显友好文案。
 */

/** isv code → 中文真翻译表 (阿里云 dysmsapi 错码 · 真用户视角) */
export const ISV_ERROR_MAP: Record<string, string> = {
  'isv.BUSINESS_LIMIT_CONTROL': '发送太频繁 · 1 小时最多 5 条 · 1 天最多 10 条 · 等等再试',
  'isv.MOBILE_NUMBER_ILLEGAL': '手机号格式错',
  'isv.MOBILE_COUNT_OVER_LIMIT': '收信人过多 · 请减少',
  'isv.SMS_SIGNATURE_ILLEGAL': '签名审核未通过 · 联系管理员',
  'isv.SMS_TEMPLATE_ILLEGAL': '短信模板审核未通过 · 联系管理员',
  'isv.AMOUNT_NOT_ENOUGH': '余额不足 · 联系管理员',
  'isv.OUT_OF_SERVICE': '服务暂不可用',
  'isv.DAY_LIMIT_CONTROL': '今日发送已达上限 · 请明天再试',
  'isv.BLACK_KEY_CONTROL_LIMIT': '内容含敏感词 · 联系管理员',
}

/**
 * sendCode 调用方真抛此 error · LoginPage 真 catch + formatSendError 真翻译。
 *
 * 老板 5-10 三期: 把 HTTP status + 后端 detail 真带过 · 真不丢 (原 `Error('send_code 502')` 真丢 detail)。
 */
export class SendCodeError extends Error {
  readonly status: number
  readonly detail?: string
  /** Retry-After header 真秒数 (status=429 时真带 · 用作倒计时) */
  readonly retryAfter?: number

  constructor(status: number, detail?: string, retryAfter?: number) {
    super(`send_code ${status}${detail ? ': ' + detail : ''}`)
    this.name = 'SendCodeError'
    this.status = status
    this.detail = detail
    this.retryAfter = retryAfter
  }
}

/**
 * status + detail → 真用户视角中文文案。
 *
 * 真规则:
 *   - 429 (cooldown) → 优先用 detail (后端真带 "请等 N 秒再重发") · fallback "发送太快 · 等等再试"
 *   - 503 (我方 deploy 错) → "服务暂不可用 · 稍后再试"
 *   - 502 + detail 含 isv.X → 查表翻译 · 表外 → 显原 detail
 *   - 4xx + detail → "发送失败 · {detail}"
 *   - 其它 → "发送失败 · {status}"
 */
export function formatSendError(status: number, detail?: string): string {
  if (status === 429) {
    if (detail) return detail
    return '发送太快 · 等等再试'
  }
  if (status === 503) {
    return '服务暂不可用 · 稍后再试'
  }
  if (status === 502 && detail) {
    for (const [code, msg] of Object.entries(ISV_ERROR_MAP)) {
      if (detail.includes(code)) return msg
    }
    // 未知 isv code · fallback 显原 detail (不吞错 · lead 调研用)
    return `网关错误 · ${detail}`
  }
  if (status === 502) {
    return 'SMS 网关错误 · 请重试'
  }
  if (detail) return `发送失败 · ${detail}`
  return `发送失败 · ${status}`
}
