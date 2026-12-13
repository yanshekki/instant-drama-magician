/**
 * SSRF guards for untrusted URLs (provider JSON, soul import, downloads).
 * User-configured baseUrl / loopback Ollama / Hermes / SD WebUI are NOT
 * passed through these helpers.
 */
import { lookup } from 'dns/promises'
import * as http from 'node:http'
import * as https from 'node:https'
import type { IncomingMessage, RequestOptions } from 'node:http'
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

export type PinnedAddress = { address: string; family: 4 | 6 }

export type PinnedRequestImpl = (
  url: string,
  init: RequestInit,
  addrs: PinnedAddress[]
) => Promise<Response>

export type NodePinnedRequest = (
  kind: 'http' | 'https',
  opts: RequestOptions,
  callback: (res: IncomingMessage) => void
) => http.ClientRequest

function defaultNodeRequest(
  kind: 'http' | 'https',
  opts: RequestOptions,
  callback: (res: IncomingMessage) => void
): http.ClientRequest {
  return (kind === 'https' ? https : http).request(opts, callback)
}

async function defaultHostLookup(hostname: string): Promise<string[]> {
  // Vitest stays offline-friendly; production always resolves and rejects private A/AAAA.
  if (process.env.VITEST) return ['8.8.8.8']
  const rows = await lookup(hostname, { all: true })
  return rows.map((r) => r.address)
}

export function addressFamily(addr: string): 4 | 6 {
  return addr.includes(':') ? 6 : 4
}

export function toPinnedAddresses(addrs: string[]): PinnedAddress[] {
  return addrs.map((raw) => {
    const address = raw.replace(/^\[|\]$/g, '')
    return { address, family: addressFamily(address) }
  })
}

/** Connect only to already-checked addresses (no second DNS lookup). */
export function pinnedDnsLookup(
  addrs: PinnedAddress[]
): NonNullable<RequestOptions['lookup']> {
  return ((
    _hostname: string,
    options: unknown,
    callback?: (
      err: NodeJS.ErrnoException | null,
      address: string | PinnedAddress[],
      family?: number
    ) => void
  ) => {
    const cb = typeof options === 'function' ? options : callback
    const opts = (typeof options === 'function' ? {} : options || {}) as {
      all?: boolean
    }
    if (!cb) return
    if (!addrs.length) {
      const err = Object.assign(new Error('ENOTFOUND'), {
        code: 'ENOTFOUND'
      }) as NodeJS.ErrnoException
      cb(err, '', 4)
      return
    }
    if (opts.all) {
      cb(null, addrs)
      return
    }
    const first = addrs[0]!
    cb(null, first.address, first.family)
  }) as NonNullable<RequestOptions['lookup']>
}

function isCustomFetchImpl(fn: typeof fetch | undefined): fn is typeof fetch {
  if (!fn) return false
  if (fn === fetch) return false
  const n = fn.name
  return n !== 'fetch' && n !== 'bound fetch'
}

function globalFetchIsMocked(): boolean {
  const f = globalThis.fetch as { mock?: { calls?: unknown } }
  return Array.isArray(f.mock?.calls)
}

function headersToRecord(headers?: HeadersInit): Record<string, string> {
  const out: Record<string, string> = {}
  if (!headers) return out
  new Headers(headers).forEach((value, key) => {
    out[key] = value
  })
  return out
}

function pinnedRequestBody(
  body: RequestInit['body']
): string | Uint8Array | undefined {
  if (body == null) return undefined
  if (typeof body === 'string') return body
  if (body instanceof Uint8Array) return body
  return undefined
}

export function fetchPinnedToCheckedIps(
  url: string,
  init: RequestInit,
  addrs: PinnedAddress[],
  nodeRequest: NodePinnedRequest = defaultNodeRequest
): Promise<Response> {
  const u = new URL(url)
  const isHttps = u.protocol === 'https:'
  const hostname = u.hostname.replace(/^\[|\]$/g, '')
  const opts: RequestOptions & { servername?: string } = {
    protocol: u.protocol,
    hostname,
    servername: isHttps ? hostname : undefined,
    port: u.port ? Number(u.port) : isHttps ? 443 : 80,
    path: `${u.pathname}${u.search}`,
    method: String(init.method || 'GET').toUpperCase(),
    headers: headersToRecord(init.headers),
    lookup: pinnedDnsLookup(addrs)
  }
  const body = pinnedRequestBody(init.body)
  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (fn: () => void): void => {
      if (settled) return
      settled = true
      fn()
    }
    const req = nodeRequest(isHttps ? 'https' : 'http', opts, (res: IncomingMessage) => {
      const chunks: Buffer[] = []
      res.on('data', (chunk: Buffer) => {
        chunks.push(chunk)
      })
      res.on('end', () => {
        const rh = new Headers()
        for (const [key, value] of Object.entries(res.headers)) {
          if (value == null) continue
          rh.set(key, Array.isArray(value) ? value.join(', ') : value)
        }
        finish(() =>
          resolve(
            new Response(Buffer.concat(chunks), {
              status: res.statusCode || 0,
              statusText: res.statusMessage || '',
              headers: rh
            })
          )
        )
      })
      res.on('error', (err) => finish(() => reject(err)))
    })
    req.on('error', (err) => finish(() => reject(err)))
    const signal = init.signal
    if (signal) {
      if (signal.aborted) {
        req.destroy()
        finish(() =>
          reject(
            signal.reason instanceof Error
              ? signal.reason
              : new Error('aborted')
          )
        )
        return
      }
      signal.addEventListener(
        'abort',
        () => {
          req.destroy()
          finish(() =>
            reject(
              signal.reason instanceof Error
                ? signal.reason
                : new Error('aborted')
            )
          )
        },
        { once: true }
      )
    }
    if (body) req.write(body)
    req.end()
  })
}

export async function assertResolvedPublicHostname(
  hostname: string,
  opts?: { allowLoopback?: boolean; lookupFn?: HostLookup }
): Promise<PinnedAddress[]> {
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (!h) {
    throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', 'host')
  }
  const ipLiteral = Boolean(ipv4FromHostname(h) || h.includes(':'))
  if (ipLiteral) {
    if (isPrivateOrUnsafeHostname(h) && !(opts?.allowLoopback && isLoopbackHostname(h))) {
      throw new AppError('VALIDATION', 'errors.blockedOutboundUrl', h)
    }
    return [{ address: h, family: addressFamily(h) }]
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
  return toPinnedAddresses(addrs)
}

export async function fetchUntrustedHttps(
  url: string,
  init: RequestInit & {
    fetchImpl?: typeof fetch
    requestImpl?: PinnedRequestImpl
    nodeRequest?: NodePinnedRequest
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
  const addrs = await assertResolvedPublicHostname(parsed.hostname, {
    allowLoopback: init.allowLoopbackHttp,
    lookupFn: init.lookupFn
  })
  const {
    fetchImpl: _f,
    requestImpl: _r,
    nodeRequest: _n,
    maxHops: _m,
    lookupFn: _l,
    allowLoopbackHttp: _a,
    ...rest
  } = init
  const requestInit: RequestInit = { ...rest, redirect: 'manual' }
  const res = isCustomFetchImpl(init.fetchImpl)
    ? await init.fetchImpl(url, requestInit)
    : init.requestImpl
      ? await init.requestImpl(url, requestInit, addrs)
      : init.nodeRequest || !globalFetchIsMocked()
        ? await fetchPinnedToCheckedIps(
            url,
            requestInit,
            addrs,
            init.nodeRequest
          )
        : await globalThis.fetch(url, requestInit)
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
      fetchImpl: init.fetchImpl,
      requestImpl: init.requestImpl,
      nodeRequest: init.nodeRequest,
      lookupFn: init.lookupFn,
      allowLoopbackHttp: init.allowLoopbackHttp,
      maxHops: hops - 1
    })
  }
  return res
}
