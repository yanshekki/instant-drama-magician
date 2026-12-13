import { describe, expect, it, vi } from 'vitest'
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
  assertResolvedPublicHostname
} from './outboundUrl'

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
    ).resolves.toBeUndefined()
    await expect(
      assertResolvedPublicHostname('127.0.0.1', { allowLoopback: true })
    ).resolves.toBeUndefined()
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
    ).resolves.toBeUndefined()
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
})
