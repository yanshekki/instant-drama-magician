import { describe, expect, it } from 'vitest'
import {
  authCookieHeader,
  clearAuthCookieHeader,
  corsHeadersForRequest,
  isAllowedCorsOrigin,
  isAuthDisabledFromEnv,
  tokenFromAuthorization,
  tokenFromCookieHeader,
  tokensEqual,
  WEB_AUTH_COOKIE
} from './webAuth'

describe('webAuth', () => {
  it('compares tokens in constant time', () => {
    expect(tokensEqual('abc', 'abc')).toBe(true)
    expect(tokensEqual('abc', 'abd')).toBe(false)
    expect(tokensEqual('ab', 'abc')).toBe(false)
    expect(tokensEqual('', '')).toBe(false)
  })

  it('reads bearer and cookie, not query', () => {
    expect(tokenFromAuthorization('Bearer secret')).toBe('secret')
    expect(tokenFromAuthorization('basic x')).toBe('')
    expect(tokenFromAuthorization(undefined)).toBe('')
    expect(tokenFromCookieHeader(`${WEB_AUTH_COOKIE}=secret; other=1`)).toBe('secret')
    expect(tokenFromCookieHeader(undefined)).toBe('')
    expect(tokenFromCookieHeader('other=1')).toBe('')
    expect(tokenFromCookieHeader('noequals')).toBe('')
    expect(tokenFromCookieHeader(`${WEB_AUTH_COOKIE}=%E0%A4%A`)).toBe('%E0%A4%A')
    expect(authCookieHeader('ab c')).toContain('HttpOnly')
    expect(authCookieHeader('ab c')).toContain('SameSite=Strict')
    expect(authCookieHeader('t')).toContain(`${WEB_AUTH_COOKIE}=t`)
    expect(clearAuthCookieHeader()).toContain('Max-Age=0')
  })

  it('CORS only reflects same-host Origin', () => {
    expect(isAllowedCorsOrigin('http://127.0.0.1:8787', '127.0.0.1:8787')).toBe(true)
    expect(isAllowedCorsOrigin('http://192.168.1.5:8787', '192.168.1.5:8787')).toBe(
      true
    )
    expect(isAllowedCorsOrigin('https://evil.example', '127.0.0.1:8787')).toBe(false)
    expect(isAllowedCorsOrigin('', '127.0.0.1:8787')).toBe(false)
    expect(isAllowedCorsOrigin('http://127.0.0.1:8787', '')).toBe(false)
    expect(isAllowedCorsOrigin('not a url', '127.0.0.1:8787')).toBe(false)
    expect(isAllowedCorsOrigin('ftp://127.0.0.1:8787', '127.0.0.1:8787')).toBe(false)
    expect(isAllowedCorsOrigin('http://localhost:8787', 'localhost:8787')).toBe(true)
    expect(isAllowedCorsOrigin('http://127.0.0.1:8787', '127.0.0.1:9999')).toBe(false)
    expect(isAllowedCorsOrigin('http://127.0.0.1:8787', '127.0.0.1')).toBe(false)
    expect(isAllowedCorsOrigin('http://localhost', 'localhost')).toBe(true)
    expect(isAllowedCorsOrigin('http://127.0.0.1:443', '127.0.0.1')).toBe(true)
    const h = corsHeadersForRequest({
      origin: 'https://evil.example',
      host: '127.0.0.1:8787'
    })
    expect(h['Access-Control-Allow-Origin']).toBeUndefined()
    const ok = corsHeadersForRequest({
      origin: 'http://127.0.0.1:8787',
      host: '127.0.0.1:8787'
    })
    expect(ok['Access-Control-Allow-Origin']).toBe('http://127.0.0.1:8787')
    expect(ok['Access-Control-Allow-Credentials']).toBe('true')
    expect(corsHeadersForRequest({}).origin).toBeUndefined()
    expect(isAllowedCorsOrigin('http://[::1]:8787', '[::1]:8787')).toBe(true)
    expect(isAllowedCorsOrigin('http://127.0.0.1:80', '127.0.0.1')).toBe(true)
    expect(tokensEqual('abcd', 'abce')).toBe(false)
  })

  it('ignores IDM_AUTH_DISABLED outside tests unless explicitly allowed', () => {
    const prevV = process.env.VITEST
    const prevN = process.env.NODE_ENV
    const prevA = process.env.IDM_AUTH_DISABLED
    const prevAllow = process.env.IDM_ALLOW_AUTH_DISABLED
    try {
      process.env.VITEST = 'true'
      process.env.IDM_AUTH_DISABLED = '1'
      delete process.env.IDM_ALLOW_AUTH_DISABLED
      expect(isAuthDisabledFromEnv()).toBe(true)
      delete process.env.VITEST
      process.env.NODE_ENV = 'test'
      expect(isAuthDisabledFromEnv()).toBe(true)
      process.env.NODE_ENV = 'production'
      expect(isAuthDisabledFromEnv()).toBe(false)
      process.env.IDM_ALLOW_AUTH_DISABLED = '1'
      expect(isAuthDisabledFromEnv()).toBe(true)
      expect(isAuthDisabledFromEnv(false)).toBe(true)
      delete process.env.IDM_AUTH_DISABLED
      delete process.env.IDM_ALLOW_AUTH_DISABLED
      expect(isAuthDisabledFromEnv(false)).toBe(false)
    } finally {
      if (prevV === undefined) delete process.env.VITEST
      else process.env.VITEST = prevV
      if (prevN === undefined) delete process.env.NODE_ENV
      else process.env.NODE_ENV = prevN
      if (prevA === undefined) delete process.env.IDM_AUTH_DISABLED
      else process.env.IDM_AUTH_DISABLED = prevA
      if (prevAllow === undefined) delete process.env.IDM_ALLOW_AUTH_DISABLED
      else process.env.IDM_ALLOW_AUTH_DISABLED = prevAllow
    }
  })
})
