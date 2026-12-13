import { describe, expect, it } from 'vitest'
import {
  isAllowedDevToolsUrl,
  isAllowedFileNavigation,
  isAllowedRendererNavigation
} from './rendererNavigation'

describe('rendererNavigation', () => {
  it('allows file and idm-media; denies remote in production', () => {
    expect(
      isAllowedRendererNavigation('file:///tmp/index.html', { isDev: false })
    ).toBe(false)
    expect(
      isAllowedRendererNavigation('file:///tmp/index.html', {
        isDev: false,
        fileRoots: ['/tmp']
      })
    ).toBe(true)
    expect(isAllowedFileNavigation('file:///etc/passwd', ['/tmp'])).toBe(false)
    expect(isAllowedFileNavigation('not-a-file', ['/tmp'])).toBe(false)
    expect(isAllowedFileNavigation('file://', ['/tmp'])).toBe(false)
    expect(
      isAllowedRendererNavigation('idm-media://local/?p=x', { isDev: false })
    ).toBe(true)
    expect(
      isAllowedRendererNavigation('https://evil.example', { isDev: false })
    ).toBe(false)
  })

  it('allows vite loopback in dev', () => {
    expect(
      isAllowedRendererNavigation('http://localhost:5173/src/main.tsx', {
        isDev: true,
        rendererDevUrl: 'http://localhost:5173'
      })
    ).toBe(true)
    expect(
      isAllowedRendererNavigation('https://evil.example', { isDev: true })
    ).toBe(false)
    expect(isAllowedDevToolsUrl('devtools://devtools')).toBe(true)
    expect(isAllowedRendererNavigation('', { isDev: true })).toBe(false)
    expect(isAllowedRendererNavigation('about:blank', { isDev: false })).toBe(
      true
    )
    expect(
      isAllowedRendererNavigation('http://127.0.0.1:5173/x', { isDev: true })
    ).toBe(true)
    expect(
      isAllowedRendererNavigation('ws://localhost:5173', { isDev: true })
    ).toBe(true)
    expect(isAllowedRendererNavigation('not a url', { isDev: true })).toBe(false)
    expect(
      isAllowedRendererNavigation('http://example.com', { isDev: true })
    ).toBe(false)
    expect(isAllowedDevToolsUrl('chrome-devtools://x')).toBe(true)
    expect(isAllowedDevToolsUrl('chrome-extension://x')).toBe(true)
    expect(isAllowedDevToolsUrl('https://x')).toBe(false)
  })
})
