/**
 * auth store · localStorage 真读写
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { makeAuthStore, login, logout, getJwt, getUser } from '../src/auth'

describe('@aily-ui/chat-app · auth store', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('makeAuthStore · slug-scoped key', () => {
    const s = makeAuthStore('xiaoxi')
    expect(s.jwtKey).toBe('xiaoxi_jwt')
    expect(s.userKey).toBe('xiaoxi_auth_user')
    expect(s.legacyUserKey).toBe('xiaoxi_user')
  })

  it('login + getJwt 同一 store · round-trip', () => {
    const s = makeAuthStore('xiaoxi')
    login(s, 'fake-jwt', { id: 'u1', phone: '13800', display_name: 'A', avatar_url: null })
    expect(getJwt(s)).toBe('fake-jwt')
    expect(getUser(s)?.id).toBe('u1')
  })

  it('login 清掉 legacy user key', () => {
    const s = makeAuthStore('interviewer')
    localStorage.setItem('interviewer_user', 'old-anon-id')
    login(s, 'jwt', { id: 'u2', phone: null, display_name: 'B' })
    expect(localStorage.getItem('interviewer_user')).toBeNull()
  })

  it('logout 清 jwt + user', () => {
    const s = makeAuthStore('xiaoxi')
    login(s, 'jwt', { id: 'u1', phone: null, display_name: '' })
    logout(s)
    expect(getJwt(s)).toBeNull()
    expect(getUser(s)).toBeNull()
  })

  it('多 slug 互不干扰', () => {
    const sa = makeAuthStore('xiaoxi')
    const sb = makeAuthStore('interviewer')
    login(sa, 'jwt-a', { id: 'a', phone: null, display_name: '' })
    login(sb, 'jwt-b', { id: 'b', phone: null, display_name: '' })
    expect(getJwt(sa)).toBe('jwt-a')
    expect(getJwt(sb)).toBe('jwt-b')
    logout(sa)
    expect(getJwt(sa)).toBeNull()
    expect(getJwt(sb)).toBe('jwt-b')
  })
})
