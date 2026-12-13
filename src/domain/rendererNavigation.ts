/**
 * Renderer navigation allowlist for the Electron main window.
 */
import { fileURLToPath } from 'url'
import { isPathInsideRoot } from './pathJail'

export function isAllowedFileNavigation(url: string, fileRoots: string[]): boolean {
  if (!url.startsWith('file:') || !fileRoots.length) return false
  try {
    const path = fileURLToPath(url)
    return fileRoots.some((root) => isPathInsideRoot(root, path))
  } catch {
    return false
  }
}

export function isAllowedRendererNavigation(
  url: string,
  opts: { isDev: boolean; rendererDevUrl?: string; fileRoots?: string[] }
): boolean {
  const raw = String(url || '')
  if (!raw) return false
  if (raw.startsWith('file:')) {
    return isAllowedFileNavigation(raw, opts.fileRoots || [])
  }
  if (raw.startsWith('idm-media:')) return true
  if (raw === 'about:blank') return true
  if (!opts.isDev) return false
  const dev = (opts.rendererDevUrl || '').trim()
  if (dev && raw.startsWith(dev)) return true
  try {
    const u = new URL(raw)
    const loopback =
      u.hostname === 'localhost' ||
      u.hostname === '127.0.0.1' ||
      u.hostname === '[::1]'
    return (
      (u.protocol === 'http:' || u.protocol === 'ws:') && loopback
    )
  } catch {
    return false
  }
}

export function isAllowedDevToolsUrl(url: string): boolean {
  return (
    url.startsWith('devtools:') ||
    url.startsWith('chrome-devtools:') ||
    url.startsWith('chrome-extension:')
  )
}
