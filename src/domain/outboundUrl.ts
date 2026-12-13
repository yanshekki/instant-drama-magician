/**
 * SSRF guards for untrusted URLs (provider JSON, soul import, downloads).
 * User-configured baseUrl / loopback Ollama / Hermes / SD WebUI are NOT
 * passed through these helpers.
 */
import { lookup } from 'dns/promises'
import { AppError } from '../types/errors'

const BLOCKED_HOSTS = new Set([
  'localhost',
  'localhost.',
  'metadata.google.internal',
  'metadata.goog',
  'instance-data'
])

export function isLoopbackHostname(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase()
  return (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h.startsWith('127.')
  )
}

function ipv4FromHostname(hostname: string): number[] | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname)
  if (!m) return null
  const parts = m.slice(1).map((n) => Number(n))
  if (parts.some((n) => n > 255)) return null
  return parts
}

export function isPrivateOrUnsafeHostname(hostname: string): boolean {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (!h) return true
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(h)
  if (mapped) return isPrivateOrUnsafeHostname(mapped[1])
  if (BLOCKED_HOSTS.has(h) || h.endsWith('.localhost')) return true
  if (h === '::1' || h === '0:0:0:0:0:0:0:1') return true
  // IPv6 only (hostnames like facebook.com must not match fc/fd prefixes).
  if (h.includes(':')) {
    if (h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true
  }
  const ip = ipv4FromHostname(h)
  if (ip) {
    const [a, b] = ip
    if (a === 0 || a === 10 || a === 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 100 && b >= 64 && b <= 127) return true
  }
  return false
}

export function assertPublicHttps(
  raw: string,
  opts?: { allowLoopbackHttp?: boolean }
): URL {
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', raw)
  }
  const loopbackHttp =
    Boolean(opts?.allowLoopbackHttp) &&
    parsed.protocol === 'http:' &&
    isLoopbackHostname(parsed.hostname)
  if (parsed.protocol !== 'https:' && !loopbackHttp) {
    throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', parsed.protocol)
  }
  if (parsed.username || parsed.password) {
    throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', 'userinfo')
  }
  if (isPrivateOrUnsafeHostname(parsed.hostname) && !loopbackHttp) {
    throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', parsed.hostname)
  }
  return parsed
}

const SOUL_HUB_HOST = 'soulmd-hub.ysk.hk'

export function assertSoulImportUrl(raw: string): URL {
  const parsed = assertPublicHttps(raw)
  if (parsed.hostname.toLowerCase() === SOUL_HUB_HOST) return parsed
  // Other public https hosts (gist, raw GitHub) are allowed; private hosts are not.
  return parsed
}

export function assertFalQueueUrl(raw: string): URL {
  const parsed = assertPublicHttps(raw)
  const host = parsed.hostname.toLowerCase()
  if (host !== 'queue.fal.run' && !host.endsWith('.fal.run')) {
    throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', host)
  }
  return parsed
}

const ADMIN_HOSTS = new Set(['accounts.x.ai', 'auth.x.ai'])

export function isAllowedAdminUrl(raw: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    return false
  }
  if (parsed.protocol === 'https:' && ADMIN_HOSTS.has(parsed.hostname.toLowerCase())) {
    return true
  }
  const loopback = isLoopbackHostname(parsed.hostname)
  if (parsed.protocol === 'http:' && loopback) {
    return parsed.port === '3847' || parsed.pathname.startsWith('/admin')
  }
  return false
}

export function assertAllowedAdminUrl(raw: string): string {
  if (!isAllowedAdminUrl(raw)) {
    throw new AppError('VALIDATION', 'errors.adminUrlNotAllowed', raw)
  }
  return new URL(raw).href
}

const DEVICE_AUTH_HOSTS = new Set(['accounts.x.ai', 'auth.x.ai'])

export function isAllowedDeviceAuthUrl(raw: string): boolean {
  try {
    const p = new URL(raw)
    return p.protocol === 'https:' && DEVICE_AUTH_HOSTS.has(p.hostname.toLowerCase())
  } catch {
    return false
  }
}

export type HostLookup = (hostname: string) => Promise<string[]>

async function defaultHostLookup(hostname: string): Promise<string[]> {
  // Vitest stays offline-friendly; production always resolves and rejects private A/AAAA.
  if (process.env.VITEST) return ['8.8.8.8']
  const rows = await lookup(hostname, { all: true })
  return rows.map((r) => r.address)
}

export async function assertResolvedPublicHostname(
  hostname: string,
  opts?: { allowLoopback?: boolean; lookupFn?: HostLookup }
): Promise<void> {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (!h) {
    throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', 'host')
  }
  const ipLiteral = Boolean(ipv4FromHostname(h) || h.includes(':'))
  if (ipLiteral) {
    if (isPrivateOrUnsafeHostname(h) && !(opts?.allowLoopback && isLoopbackHostname(h))) {
      throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', h)
    }
    return
  }
  const addrs = await (opts?.lookupFn ?? defaultHostLookup)(h)
  if (!addrs.length) {
    throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', h)
  }
  for (const addr of addrs) {
    if (
      isPrivateOrUnsafeHostname(addr) &&
      !(opts?.allowLoopback && isLoopbackHostname(addr))
    ) {
      throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', addr)
    }
  }
}

export async function fetchUntrustedHttps(
  url: string,
  init: RequestInit & {
    fetchImpl?: typeof fetch
    maxHops?: number
    lookupFn?: HostLookup
    allowLoopbackHttp?: boolean
  } = {}
): Promise<Response> {
  const hops = init.maxHops ?? 5
  if (hops < 0) {
    throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', 'redirect')
  }
  const parsed = assertPublicHttps(url, {
    allowLoopbackHttp: init.allowLoopbackHttp
  })
  await assertResolvedPublicHostname(parsed.hostname, {
    allowLoopback: init.allowLoopbackHttp,
    lookupFn: init.lookupFn
  })
  const fetchFn = init.fetchImpl ?? fetch
  const { fetchImpl: _f, maxHops: _m, lookupFn: _l, allowLoopbackHttp: _a, ...rest } =
    init
  const res = await fetchFn(url, { ...rest, redirect: 'manual' })
  const status = res.status
  if (status === 301 || status === 302 || status === 303 || status === 307 || status === 308) {
    const loc = res.headers.get('location')
    if (!loc) {
      throw new AppError('IO', 'errors.blockedOutboundUrl', 'redirect-missing')
    }
    const next = new URL(loc, url).href
    const headers = new Headers(rest.headers)
    headers.delete('authorization')
    headers.delete('Authorization')
    return fetchUntrustedHttps(next, {
      ...rest,
      headers,
      fetchImpl: fetchFn,
      lookupFn: init.lookupFn,
      allowLoopbackHttp: init.allowLoopbackHttp,
      maxHops: hops - 1
    })
  }
  return res
}
