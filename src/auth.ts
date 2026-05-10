/**
 * auth 状态 (localStorage) · 接受 slug-scoped key.
 *
 * key 形如:
 *   <slug>_jwt
 *   <slug>_auth_user
 */

import type { AuthUser } from './types'

export interface AuthStore {
  jwtKey: string
  userKey: string
  legacyUserKey: string
}

export function makeAuthStore(slug: string): AuthStore {
  return {
    jwtKey: `${slug}_jwt`,
    userKey: `${slug}_auth_user`,
    legacyUserKey: `${slug}_user`, // 兼容老的 Phase 2 匿名 id
  }
}

export function login(store: AuthStore, jwt: string, user: AuthUser | undefined): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(store.jwtKey, jwt)
    if (user) localStorage.setItem(store.userKey, JSON.stringify(user))
    localStorage.removeItem(store.legacyUserKey)
  } catch {
    /* 忽略 */
  }
}

export function logout(store: AuthStore): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(store.jwtKey)
    localStorage.removeItem(store.userKey)
    localStorage.removeItem(store.legacyUserKey)
  } catch {
    /* 忽略 */
  }
}

export function getJwt(store: AuthStore): string | null {
  if (typeof window === 'undefined') return null
  try {
    return localStorage.getItem(store.jwtKey)
  } catch {
    return null
  }
}

export function getUser(store: AuthStore): AuthUser | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(store.userKey)
    if (!raw) return null
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}
