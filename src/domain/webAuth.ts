/**
 * HTTP auth helpers: token compare, CORS, cookies. Query-string tokens are
 * parsed for residual tests but are NOT accepted as credentials.
 */
import { timingSafeEqual } from 'crypto'

export const WEB_AUTH_COOKIE = 'idm_auth'

export function tokensEqual(left: string, right: string): boolean {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  if (a.length !== b.length) {
    if (a.length > 0) timingSafeEqual(a, Buffer.alloc(a.length))
    return false
  }
  if (a.length === 0) return false
  return timingSafeEqual(a, b)
}

export function tokenFromAuthorization(authorization: string | undefined): string {
  const h = authorization || ''
  if (h.toLowerCase().startsWith('bearer ')) return h.slice(7).trim()
  return ''
}

export function tokenFromCookieHeader(cookie: string | undefined): string {
  if (!cookie) return ''
  const parts = cookie.split(';')
  for (const part of parts) {
    const idx = part.indexOf('=')
    if (idx < 0) continue
    const name = part.slice(0, idx).trim()
    if (name === WEB_AUTH_COOKIE) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim())
      } catch {
        return part.slice(idx + 1).trim()
      }
    }
  }
  return ''
}

export function authCookieHeader(token: string, maxAgeSec = 60 * 60 * 24 * 7): string {
  return `${WEB_AUTH_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSec}`
}

export function clearAuthCookieHeader(): string {
  return `${WEB_AUTH_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`
}

export function isAllowedCorsOrigin(origin: string, hostHeader: string | undefined): boolean {
  if (!origin || !hostHeader) return false
  let o: URL
  try {
    o = new URL(origin)
  } catch {
    return false
  }
  if (o.protocol !== 'http:' && o.protocol !== 'https:') return false
  const host = hostHeader.trim().toLowerCase()
  const originHost = (o.host || '').toLowerCase()
  if (originHost === host) return true
  // Host header may omit default port; Origin includes it for non-80.
  const hostNoPort = host.replace(/:\d+$/, '')
  const originNoPort = originHost.replace(/:\d+$/, '')
  if (
    originNoPort === hostNoPort &&
    (isLoopbackHostLabel(originNoPort) || originNoPort === hostNoPort)
  ) {
    if (o.port && host.includes(':') && o.port !== host.split(':').pop()) {
      return false
    }
    if (!host.includes(':') && o.port && o.port !== '80' && o.port !== '443') {
      return false
    }
    return originNoPort === hostNoPort && isLoopbackHostLabel(originNoPort)
  }
  return false
}

function isLoopbackHostLabel(h: string): boolean {
  return h === '127.0.0.1' || h === 'localhost' || h === '[::1]' || h === '::1'
}

/** Env/flag auth bypass is ignored outside tests unless explicitly allowed. */
export function isAuthDisabledFromEnv(flag?: boolean): boolean {
  const envOn =
    process.env.IDM_AUTH_DISABLED === '1' ||
    process.env.IDM_AUTH_DISABLED === 'true'
  const requested = Boolean(flag) || envOn
  if (!requested) return false
  return (
    process.env.VITEST === 'true' ||
    process.env.NODE_ENV === 'test' ||
    process.env.IDM_ALLOW_AUTH_DISABLED === '1'
  )
}

export function corsHeadersForRequest(opts: {
  origin?: string
  host?: string
}): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
  }
  const origin = (opts.origin || '').trim()
  if (origin && isAllowedCorsOrigin(origin, opts.host)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Credentials'] = 'true'
    headers.Vary = 'Origin'
  }
  return headers
}
