/**
 * formatSendError + SendCodeError 真测试。
 *
 * 老板 5-10 DEFECT-001 三期: prod alert 显 `send_code 502` 老板看不懂。
 * 验真翻译: isv.X → 友好中文 · unknown isv → fallback · 4xx/5xx 文案。
 */
import { describe, it, expect } from 'vitest'
import { formatSendError, SendCodeError, ISV_ERROR_MAP } from '../src/sendError'

describe('@aily-ui/chat-app · formatSendError', () => {
  it('isv.BUSINESS_LIMIT_CONTROL 真翻译 (老板 5-10 真撞案例)', () => {
    const msg = formatSendError(502, 'SMS 网关错误: isv.BUSINESS_LIMIT_CONTROL')
    expect(msg).toContain('发送太频繁')
    expect(msg).toContain('1 小时')
    expect(msg).toContain('1 天')
  })

  it('isv.MOBILE_NUMBER_ILLEGAL 真翻译', () => {
    const msg = formatSendError(502, 'SMS 网关错误: isv.MOBILE_NUMBER_ILLEGAL')
    expect(msg).toBe('手机号格式错')
  })

  it('isv.SMS_SIGNATURE_ILLEGAL 真翻译 → 联系管理员', () => {
    const msg = formatSendError(502, 'isv.SMS_SIGNATURE_ILLEGAL')
    expect(msg).toContain('签名审核未通过')
    expect(msg).toContain('管理员')
  })

  it('未知 isv code · fallback 显原 detail (不吞错)', () => {
    const msg = formatSendError(502, 'isv.WEIRD_NEW_CODE')
    expect(msg).toContain('网关错误')
    expect(msg).toContain('isv.WEIRD_NEW_CODE')
  })

  it('502 没 detail · 通用 SMS 网关文案', () => {
    const msg = formatSendError(502)
    expect(msg).toContain('SMS 网关错误')
  })

  it('429 + detail (后端真带"请等 N 秒") · 直接显 detail', () => {
    const msg = formatSendError(429, '请等 42 秒再重发')
    expect(msg).toBe('请等 42 秒再重发')
  })

  it('429 没 detail · fallback', () => {
    const msg = formatSendError(429)
    expect(msg).toContain('发送太快')
  })

  it('503 (我方 deploy 错) · 真"服务暂不可用"', () => {
    const msg = formatSendError(503, 'SMS 服务暂不可用')
    expect(msg).toContain('服务暂不可用')
  })

  it('其它 4xx + detail · 真"发送失败 · {detail}"', () => {
    const msg = formatSendError(400, 'phone invalid')
    expect(msg).toBe('发送失败 · phone invalid')
  })

  it('其它 status 没 detail · 真"发送失败 · {status}"', () => {
    const msg = formatSendError(500)
    expect(msg).toBe('发送失败 · 500')
  })

  it('ISV_ERROR_MAP 至少含 6 类常见 isv (覆盖业务限流 / 黑名单 / 签名 / 模板 / 余额 / 服务下架)', () => {
    expect(ISV_ERROR_MAP).toHaveProperty('isv.BUSINESS_LIMIT_CONTROL')
    expect(ISV_ERROR_MAP).toHaveProperty('isv.MOBILE_NUMBER_ILLEGAL')
    expect(ISV_ERROR_MAP).toHaveProperty('isv.SMS_SIGNATURE_ILLEGAL')
    expect(ISV_ERROR_MAP).toHaveProperty('isv.SMS_TEMPLATE_ILLEGAL')
    expect(ISV_ERROR_MAP).toHaveProperty('isv.AMOUNT_NOT_ENOUGH')
    expect(ISV_ERROR_MAP).toHaveProperty('isv.OUT_OF_SERVICE')
  })
})

describe('@aily-ui/chat-app · SendCodeError', () => {
  it('真带 status + detail + retryAfter', () => {
    const e = new SendCodeError(429, '请等 30 秒', 30)
    expect(e.status).toBe(429)
    expect(e.detail).toBe('请等 30 秒')
    expect(e.retryAfter).toBe(30)
    expect(e.name).toBe('SendCodeError')
    expect(e instanceof Error).toBe(true)
  })

  it('message 真含 status + detail (debug 用)', () => {
    const e = new SendCodeError(502, 'SMS 网关错误: isv.BUSINESS_LIMIT_CONTROL')
    expect(e.message).toContain('502')
    expect(e.message).toContain('isv.BUSINESS_LIMIT_CONTROL')
  })

  it('detail / retryAfter 都 optional', () => {
    const e = new SendCodeError(500)
    expect(e.status).toBe(500)
    expect(e.detail).toBeUndefined()
    expect(e.retryAfter).toBeUndefined()
  })

  it('真 instanceof SendCodeError + Error · 真捕获兼容', () => {
    const e = new SendCodeError(502)
    expect(e instanceof SendCodeError).toBe(true)
    expect(e instanceof Error).toBe(true)
  })
})
