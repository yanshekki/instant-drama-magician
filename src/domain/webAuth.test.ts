import { describe, expect, it } from 'vitest'
import {
  authCookieHeader,
  clearAuthCookieHeader,
  corsHeadersForRequest,
  isAllowedCorsOrigin,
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
})
