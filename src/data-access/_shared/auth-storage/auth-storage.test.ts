import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  SESSION_COOKIE_NAME,
  clearSession,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  isAllowedBackofficeRole,
  rotateTokens,
  saveSession,
  syncSessionCookie,
} from '@/data-access/_shared/auth-storage'
import type { UserDetailParsed } from '@keimelion/sdk/schemas'

const STORED_USER_KEY = 'keimelion_user'
const ACCESS_TOKEN_KEY = 'keimelion_access_token'
const REFRESH_TOKEN_KEY = 'keimelion_refresh_token'

function readSessionCookie(): string | null {
  const match = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${SESSION_COOKIE_NAME}=`))
  if (!match) return null
  const value = match.split('=')[1] ?? ''
  return value === '' ? null : value
}

function forceClearSessionCookie(): void {
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0`
}

const ADMIN_USER: UserDetailParsed = {
  id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  email: 'admin@keimelion.app',
  username: 'admin',
  authProvider: 'email' as const,
  role: 'admin' as const,
  avatarImageId: null,
  avatar: null,
  isCgvAccepted: true,
  cgvAcceptedAt: null,
  isMarketingOptedIn: false,
  firstName: null,
  lastName: null,
  emailPreferences: { news: false, giftReserved: false },
  locale: 'en' as const,
  defaultCurrency: 'EUR' as const,
  emailVerifiedAt: null,
  emailVerificationDeadlineAt: null,
  lastActiveAt: null,
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: new Date('2024-01-01T00:00:00.000Z'),
}

const MODERATOR_USER: UserDetailParsed = { ...ADMIN_USER, role: 'moderator' as const }
const REGULAR_USER: UserDetailParsed = { ...ADMIN_USER, role: 'user' as const }

beforeEach(() => {
  localStorage.clear()
  forceClearSessionCookie()
})

afterEach(() => {
  localStorage.clear()
  forceClearSessionCookie()
})

describe('isAllowedBackofficeRole', () => {
  it('accepts admin', () => {
    expect(isAllowedBackofficeRole('admin')).toBe(true)
  })

  it('accepts moderator', () => {
    expect(isAllowedBackofficeRole('moderator')).toBe(true)
  })

  it('rejects user', () => {
    expect(isAllowedBackofficeRole('user')).toBe(false)
  })

  it('rejects unknown role strings', () => {
    expect(isAllowedBackofficeRole('superadmin')).toBe(false)
    expect(isAllowedBackofficeRole('')).toBe(false)
  })
})

describe('saveSession / clearSession', () => {
  it('writes token, refresh token, user, and role cookie atomically', () => {
    saveSession('tok-abc', 'refresh-abc', ADMIN_USER)
    expect(getAccessToken()).toBe('tok-abc')
    expect(getRefreshToken()).toBe('refresh-abc')
    expect(getStoredUser()).toEqual(ADMIN_USER)
    expect(readSessionCookie()).toBe('admin')
  })

  it('writes the moderator role in the cookie', () => {
    saveSession('tok-mod', 'refresh-mod', MODERATOR_USER)
    expect(readSessionCookie()).toBe('moderator')
  })

  it('clears token, refresh token, user, and cookie atomically', () => {
    saveSession('tok', 'refresh-tok', ADMIN_USER)
    clearSession()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
    expect(getStoredUser()).toBeNull()
    expect(readSessionCookie()).toBeNull()
  })
})

describe('rotateTokens', () => {
  it('updates both tokens without touching the stored user or cookie', () => {
    saveSession('old-access', 'old-refresh', ADMIN_USER)
    rotateTokens('new-access', 'new-refresh')
    expect(getAccessToken()).toBe('new-access')
    expect(getRefreshToken()).toBe('new-refresh')
    expect(getStoredUser()).toEqual(ADMIN_USER)
    expect(readSessionCookie()).toBe('admin')
  })
})

describe('getRefreshToken', () => {
  it('returns null when no refresh token is stored', () => {
    expect(getRefreshToken()).toBeNull()
  })

  it('returns the stored refresh token', () => {
    localStorage.setItem(REFRESH_TOKEN_KEY, 'rf-token')
    expect(getRefreshToken()).toBe('rf-token')
  })
})

describe('getStoredUser', () => {
  it('returns null when no user is stored', () => {
    expect(getStoredUser()).toBeNull()
  })

  it('returns null and clears the session when stored JSON is tampered', () => {
    saveSession('tok', 'refresh-tok', ADMIN_USER)
    localStorage.setItem(STORED_USER_KEY, '{not valid json at all!!!}')
    expect(getStoredUser()).toBeNull()
    expect(localStorage.getItem(STORED_USER_KEY)).toBeNull()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
    expect(readSessionCookie()).toBeNull()
  })

  it('returns null and clears the session when stored JSON has wrong shape', () => {
    saveSession('tok', 'refresh-tok', ADMIN_USER)
    localStorage.setItem(STORED_USER_KEY, JSON.stringify({ foo: 'bar' }))
    expect(getStoredUser()).toBeNull()
    expect(localStorage.getItem(STORED_USER_KEY)).toBeNull()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
    expect(readSessionCookie()).toBeNull()
  })
})

describe('syncSessionCookie', () => {
  it('writes the role when a valid stored user exists', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, 'tok')
    localStorage.setItem(STORED_USER_KEY, JSON.stringify(ADMIN_USER))
    expect(readSessionCookie()).toBeNull()
    syncSessionCookie()
    expect(readSessionCookie()).toBe('admin')
  })

  it('clears the cookie when no user is stored', () => {
    document.cookie = `${SESSION_COOKIE_NAME}=admin; path=/; max-age=3600`
    expect(readSessionCookie()).toBe('admin')
    syncSessionCookie()
    expect(readSessionCookie()).toBeNull()
  })

  it('clears the cookie when the stored user has a disallowed role', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, 'tok')
    localStorage.setItem(STORED_USER_KEY, JSON.stringify(REGULAR_USER))
    document.cookie = `${SESSION_COOKIE_NAME}=admin; path=/; max-age=3600`
    syncSessionCookie()
    expect(readSessionCookie()).toBeNull()
  })
})
