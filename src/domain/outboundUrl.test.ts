import { describe, expect, it, vi } from 'vitest'
import { EventEmitter } from 'node:events'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import type { IncomingMessage, RequestOptions } from 'node:http'
import {
  assertAllowedAdminUrl,
  assertFalQueueUrl,
  assertPublicHttps,
  assertSoulImportUrl,
  fetchUntrustedHttps,
  isAllowedAdminUrl,
  isAllowedDeviceAuthUrl,
  isLoopbackHostname,
  isPrivateOrUnsafeHostname,
  assertResolvedPublicHostname,
  pinnedDnsLookup,
  toPinnedAddresses,
  fetchPinnedToCheckedIps,
  type NodePinnedRequest
} from './outboundUrl'

function fakeReq(opts?: {
  status?: number
  body?: string
  headers?: Record<string, string | string[] | undefined>
  onCreate?: (opts: RequestOptions, req: EventEmitter) => void
  fail?: Error
  resFail?: Error
}): NodePinnedRequest {
  return (_kind, requestOpts, cb) => {
    const req = new EventEmitter() as EventEmitter & {
      write: (chunk?: string | Uint8Array) => void
      end: () => void
      destroy: () => void
    }
    req.write = () => undefined
    req.destroy = () => undefined
    req.end = () => {
      if (opts?.fail) {
        queueMicrotask(() => req.emit('error', opts.fail))
        return
      }
      const res = new EventEmitter() as EventEmitter & IncomingMessage
      ;(res as { statusCode: number }).statusCode = opts?.status ?? 200
      ;(res as { statusMessage: string }).statusMessage = 'OK'
      ;(res as { headers: Record<string, string | string[] | undefined> }).headers =
        opts?.headers ?? {}
      queueMicrotask(() => {
        cb(res)
        if (opts?.resFail) {
          res.emit('error', opts.resFail)
          return
        }
        if (opts?.body) res.emit('data', Buffer.from(opts.body))
        res.emit('end')
      })
    }
    opts?.onCreate?.(requestOpts, req)
    return req as ReturnType<NodePinnedRequest>
  }
}

describe('outboundUrl', () => {
  it('blocks private, link-local, and metadata hosts', () => {
    expect(isPrivateOrUnsafeHostname('127.0.0.1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('10.0.0.1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('192.168.1.1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('169.254.169.254')).toBe(true)
    expect(isPrivateOrUnsafeHostname('localhost')).toBe(true)
    expect(isPrivateOrUnsafeHostname('soulmd-hub.ysk.hk')).toBe(false)
    expect(isPrivateOrUnsafeHostname('queue.fal.run')).toBe(false)
    expect(isPrivateOrUnsafeHostname('facebook.com')).toBe(false)
    expect(isPrivateOrUnsafeHostname('fd.example.com')).toBe(false)
    expect(() => assertPublicHttps('http://example.com')).toThrow(/blockedOutboundUrl/)
    expect(() => assertPublicHttps('https://127.0.0.1/x')).toThrow(/blockedOutboundUrl/)
    expect(assertPublicHttps('https://soulmd-hub.ysk.hk/a').hostname).toBe(
      'soulmd-hub.ysk.hk'
    )
  })

  it('allows loopback http only when opted in', () => {
    expect(
      assertPublicHttps('http://127.0.0.1:11434/v1', { allowLoopbackHttp: true })
        .port
    ).toBe('11434')
  })

  it('restricts soul / fal / admin URLs', () => {
    expect(assertSoulImportUrl('https://soulmd-hub.ysk.hk/s').hostname).toBe(
      'soulmd-hub.ysk.hk'
    )
    expect(assertFalQueueUrl('https://queue.fal.run/x/status').hostname).toBe(
      'queue.fal.run'
    )
    expect(() => assertFalQueueUrl('https://evil.example/x')).toThrow()
    expect(isAllowedAdminUrl('https://accounts.x.ai/')).toBe(true)
    expect(isAllowedAdminUrl('http://127.0.0.1:3847/admin')).toBe(true)
    expect(isAllowedAdminUrl('file:///etc/passwd')).toBe(false)
    expect(assertAllowedAdminUrl('https://accounts.x.ai')).toContain('accounts.x.ai')
    expect(() => assertAllowedAdminUrl('https://evil.test')).toThrow(/adminUrlNotAllowed/)
    expect(isAllowedDeviceAuthUrl('https://accounts.x.ai/device')).toBe(true)
    expect(isAllowedDeviceAuthUrl('https://example.com/verify')).toBe(false)
    expect(isAllowedAdminUrl('not a url')).toBe(false)
    expect(isAllowedDeviceAuthUrl('not a url')).toBe(false)
    expect(isAllowedAdminUrl('http://127.0.0.1:3847/')).toBe(true)
    expect(isAllowedAdminUrl('https://auth.x.ai/login')).toBe(true)
  })

  it('follows redirects without Authorization', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: 'https://cdn.example/v.mp4' }
        })
      )
      .mockResolvedValueOnce(new Response('ok', { status: 200 }))
    const res = await fetchUntrustedHttps('https://queue.fal.run/x', {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      headers: { Authorization: 'Bearer secret' }
    })
    expect(res.status).toBe(200)
    const second = fetchImpl.mock.calls[1][1] as RequestInit
    const h = new Headers(second.headers)
    expect(h.get('authorization')).toBeNull()
    expect(second.redirect).toBe('manual')
  })

  it('rejects redirect loops and missing Location', async () => {
    await expect(
      fetchUntrustedHttps('https://example.com/x', { maxHops: -1 })
    ).rejects.toThrow(/blockedOutboundUrl/)
    const missing = vi.fn().mockResolvedValue(
      new Response(null, { status: 302, headers: {} })
    )
    await expect(
      fetchUntrustedHttps('https://example.com/x', {
        fetchImpl: missing as unknown as typeof fetch
      })
    ).rejects.toThrow(/blockedOutboundUrl/)
    expect(() => assertPublicHttps('https://user:pass@example.com/x')).toThrow(
      /blockedOutboundUrl/
    )
    expect(isPrivateOrUnsafeHostname('169.254.1.1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('172.16.0.1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('100.64.1.1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('metadata.google.internal')).toBe(true)
    expect(() => assertPublicHttps('not a url')).toThrow(/blockedOutboundUrl/)
    expect(isPrivateOrUnsafeHostname('')).toBe(true)
    expect(isPrivateOrUnsafeHostname('::1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('0:0:0:0:0:0:0:1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('fe80::1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('fc00::1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('fd12::1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('0.0.0.0')).toBe(true)
    expect(isPrivateOrUnsafeHostname('foo.localhost')).toBe(true)
    expect(isLoopbackHostname('127.0.0.2')).toBe(true)
    expect(isLoopbackHostname('0.0.0.0')).toBe(true)
    expect(isLoopbackHostname('[::1]')).toBe(true)
    expect(isLoopbackHostname('example.com')).toBe(false)
    expect(assertFalQueueUrl('https://foo.fal.run/x').hostname).toBe('foo.fal.run')
    expect(isPrivateOrUnsafeHostname('::ffff:10.0.0.1')).toBe(true)
    expect(isPrivateOrUnsafeHostname('::ffff:8.8.8.8')).toBe(false)
  })

  it('rejects DNS that resolves to a private address', async () => {
    await expect(
      assertResolvedPublicHostname('evil.example', {
        lookupFn: async () => ['169.254.169.254']
      })
    ).rejects.toThrow(/blockedOutboundUrl/)
    await expect(
      assertResolvedPublicHostname('cdn.example', {
        lookupFn: async () => ['8.8.8.8']
      })
    ).resolves.toEqual([{ address: '8.8.8.8', family: 4 }])
    await expect(
      assertResolvedPublicHostname('127.0.0.1', { allowLoopback: true })
    ).resolves.toEqual([{ address: '127.0.0.1', family: 4 }])
    await expect(assertResolvedPublicHostname('10.1.1.1')).rejects.toThrow(
      /blockedOutboundUrl/
    )
    await expect(
      assertResolvedPublicHostname('cdn.example', { lookupFn: async () => [] })
    ).rejects.toThrow(/blockedOutboundUrl/)
    await expect(assertResolvedPublicHostname('')).rejects.toThrow(
      /blockedOutboundUrl/
    )
    await expect(
      assertResolvedPublicHostname('::1', { allowLoopback: true })
    ).resolves.toEqual([{ address: '::1', family: 6 }])
    await expect(
      fetchUntrustedHttps('https://queue.fal.run/x', {
        fetchImpl: vi.fn().mockResolvedValue(
          new Response(null, {
            status: 302,
            headers: { location: 'https://evil.example/steal' }
          })
        ) as unknown as typeof fetch,
        lookupFn: async (h) =>
          h === 'evil.example' ? ['127.0.0.1'] : ['8.8.8.8']
      })
    ).rejects.toThrow(/blockedOutboundUrl/)
  })

  it('follows 307 relative redirects', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 307,
          headers: { location: '/next' }
        })
      )
      .mockResolvedValueOnce(new Response('ok', { status: 200 }))
    const res = await fetchUntrustedHttps('https://queue.fal.run/x', {
      fetchImpl: fetchImpl as unknown as typeof fetch
    })
    expect(res.status).toBe(200)
    expect(String(fetchImpl.mock.calls[1][0])).toContain('queue.fal.run/next')
  })

  it('pins checked IPs on lookup and the later connection', async () => {
    const addrs = toPinnedAddresses(['1.2.3.4', '2606:4700::1'])
    expect(addrs).toEqual([
      { address: '1.2.3.4', family: 4 },
      { address: '2606:4700::1', family: 6 }
    ])
    const lookup = pinnedDnsLookup(addrs)
    lookup('cdn.example', {}, (err, address, family) => {
      expect(err).toBeNull()
      expect(address).toBe('1.2.3.4')
      expect(family).toBe(4)
    })
    lookup('cdn.example', { all: true }, (err, list) => {
      expect(err).toBeNull()
      expect(list).toEqual(addrs)
    })
    pinnedDnsLookup(addrs)('cdn.example', (err, address, family) => {
      expect(err).toBeNull()
      expect(address).toBe('1.2.3.4')
      expect(family).toBe(4)
    })
    pinnedDnsLookup([])('cdn.example', {}, (err) => {
      expect((err as NodeJS.ErrnoException | null)?.code).toBe('ENOTFOUND')
    })
    pinnedDnsLookup(addrs)('cdn.example', {})

    const pinned: { url: string; ips: string[] }[] = []
    const res = await fetchUntrustedHttps('https://queue.fal.run/x', {
      lookupFn: async () => ['1.2.3.4'],
      requestImpl: async (url, _init, resolved) => {
        pinned.push({ url, ips: resolved.map((a) => a.address) })
        return new Response('ok', { status: 200 })
      }
    })
    expect(res.status).toBe(200)
    expect(pinned).toEqual([{ url: 'https://queue.fal.run/x', ips: ['1.2.3.4'] }])

    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('spy-ok'))
    try {
      const mocked = await fetchUntrustedHttps('https://queue.fal.run/x', {
        lookupFn: async () => ['1.2.3.4']
      })
      expect(await mocked.text()).toBe('spy-ok')
      expect(String(spy.mock.calls[0]?.[0])).toContain('queue.fal.run')
    } finally {
      spy.mockRestore()
    }
  })

  it('https.request lookup returns the checked IP, not a second DNS result', async () => {
    const seen: {
      hostname?: string
      servername?: string
      lookedUp?: string
      family?: number
      wrote?: string
      kind?: string
    } = {}
    const res = await fetchUntrustedHttps('https://queue.fal.run/x', {
      lookupFn: async () => ['1.2.3.4'],
      method: 'POST',
      body: '{"a":1}',
      headers: { 'content-type': 'application/json' },
      nodeRequest: (kind, requestOpts, cb) => {
        seen.kind = kind
        seen.hostname = requestOpts.hostname
        seen.servername = requestOpts.servername as string | undefined
        const lookup = requestOpts.lookup as
          | ((
              hostname: string,
              options: object,
              callback: (
                err: NodeJS.ErrnoException | null,
                address: string,
                family: number
              ) => void
            ) => void)
          | undefined
        lookup?.('queue.fal.run', {}, (_err, address, family) => {
          seen.lookedUp = address
          seen.family = family
        })
        const req = fakeReq({
          body: 'ok',
          headers: {
            'content-type': 'text/plain',
            'set-cookie': ['a=1', 'b=2']
          }
        })(kind, requestOpts, cb)
        const inner = req.write.bind(req)
        req.write = ((chunk: string | Uint8Array, ...rest: unknown[]) => {
          seen.wrote = String(chunk)
          return (inner as (...args: unknown[]) => unknown)(chunk, ...rest)
        }) as typeof req.write
        return req
      }
    })
    expect(res.status).toBe(200)
    expect(await res.text()).toBe('ok')
    expect(seen.kind).toBe('https')
    expect(seen.hostname).toBe('queue.fal.run')
    expect(seen.servername).toBe('queue.fal.run')
    expect(seen.lookedUp).toBe('1.2.3.4')
    expect(seen.family).toBe(4)
    expect(seen.wrote).toBe('{"a":1}')

    const viaDefaultFetch = await fetchUntrustedHttps('https://queue.fal.run/x', {
      fetchImpl: fetch,
      lookupFn: async () => ['1.2.3.4'],
      nodeRequest: fakeReq({ body: 'def' })
    })
    expect(await viaDefaultFetch.text()).toBe('def')

    const bound = fetch.bind(globalThis)
    const viaBound = await fetchUntrustedHttps('https://queue.fal.run/x', {
      fetchImpl: bound,
      lookupFn: async () => ['1.2.3.4'],
      nodeRequest: fakeReq({ body: 'bound' })
    })
    expect(await viaBound.text()).toBe('bound')

    const viaUnknownBody = await fetchPinnedToCheckedIps(
      'https://queue.fal.run/x',
      { body: new URLSearchParams('a=1') },
      [{ address: '1.2.3.4', family: 4 }],
      fakeReq({ body: 'nobody' })
    )
    expect(await viaUnknownBody.text()).toBe('nobody')
  })

  it('aborts a pinned request before connect and while in flight', async () => {
    const hang: NodePinnedRequest = () => {
      const req = new EventEmitter() as EventEmitter & {
        write: () => void
        end: () => void
        destroy: () => void
      }
      req.write = () => undefined
      req.end = () => undefined
      req.destroy = () => undefined
      return req as ReturnType<NodePinnedRequest>
    }
    const already = new AbortController()
    already.abort(new Error('stop'))
    await expect(
      fetchUntrustedHttps('https://queue.fal.run/x', {
        lookupFn: async () => ['1.2.3.4'],
        signal: already.signal,
        nodeRequest: hang
      })
    ).rejects.toThrow(/stop/)

    let started!: () => void
    const startedP = new Promise<void>((resolve) => {
      started = resolve
    })
    const hangAfterStart: NodePinnedRequest = () => {
      started()
      const req = new EventEmitter() as EventEmitter & {
        write: () => void
        end: () => void
        destroy: () => void
      }
      req.write = () => undefined
      req.end = () => undefined
      req.destroy = () => undefined
      return req as ReturnType<NodePinnedRequest>
    }
    const live = new AbortController()
    const pending = fetchUntrustedHttps('https://queue.fal.run/x', {
      lookupFn: async () => ['1.2.3.4'],
      signal: live.signal,
      nodeRequest: hangAfterStart
    })
    await startedP
    live.abort('later')
    await expect(pending).rejects.toThrow(/aborted/)
  })

  it('pins loopback http and follows requestImpl redirects', async () => {
    const res = await fetchUntrustedHttps('http://127.0.0.1:9/x', {
      allowLoopbackHttp: true,
      body: Uint8Array.from([1, 2]),
      nodeRequest: fakeReq({
        body: 'ok',
        headers: { 'x-empty': undefined }
      })
    })
    expect(res.status).toBe(200)

    let hops = 0
    const redirected = await fetchUntrustedHttps('https://queue.fal.run/x', {
      lookupFn: async () => ['1.2.3.4'],
      requestImpl: async () => {
        hops += 1
        if (hops === 1) {
          return new Response(null, {
            status: 302,
            headers: { location: '/y', authorization: 'Bearer drop' }
          })
        }
        return new Response('ok', { status: 200 })
      }
    })
    expect(hops).toBe(2)
    expect(await redirected.text()).toBe('ok')
  })

  it('fetchPinnedToCheckedIps rejects request errors', async () => {
    await expect(
      fetchPinnedToCheckedIps(
        'https://queue.fal.run/x',
        {},
        [{ address: '1.2.3.4', family: 4 }],
        fakeReq({ fail: new Error('boom') })
      )
    ).rejects.toThrow(/boom/)
    await expect(
      fetchPinnedToCheckedIps(
        'https://queue.fal.run/x',
        {},
        [{ address: '1.2.3.4', family: 4 }],
        fakeReq({ resFail: new Error('res-fail') })
      )
    ).rejects.toThrow(/res-fail/)
    const ac = new AbortController()
    ac.abort('nope')
    await expect(
      fetchPinnedToCheckedIps(
        'https://queue.fal.run/x',
        { signal: ac.signal },
        [{ address: '1.2.3.4', family: 4 }],
        fakeReq()
      )
    ).rejects.toThrow(/aborted/)
  })

  it('pins loopback http to a real local listener', async () => {
    const seen: string[] = []
    const server = http.createServer((req, res) => {
      seen.push(String(req.headers.host))
      let body = ''
      req.on('data', (c) => {
        body += String(c)
      })
      req.on('end', () => {
        res.writeHead(200, { 'content-type': 'text/plain' })
        res.end(body === 'hi' ? 'pong' : 'ok')
      })
    })
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve())
    })
    const port = (server.address() as AddressInfo).port
    try {
      const res = await fetchUntrustedHttps(`http://127.0.0.1:${port}/x`, {
        allowLoopbackHttp: true,
        method: 'POST',
        body: 'hi'
      })
      expect(res.status).toBe(200)
      expect(await res.text()).toBe('pong')
      expect(seen[0]).toContain(`127.0.0.1:${port}`)
    } finally {
      server.close()
    }
  })
})
