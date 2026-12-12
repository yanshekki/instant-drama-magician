/**
 * Domain IPC handlers (split for maintainability).
 */
import { AppError } from '../../types/errors'
import { parseOpenExternalUrl, openExternalUrlSafe } from '../../domain/safeOpen'
import type { HandlerContext } from './context'
import { jailHttpPath } from '../pathGuard'

export function registerShellHandlers(ctx: HandlerContext): void {
  const {
    reg,
    host
  } = ctx

// ─── Shell helpers ─────────────────────────────────────────
reg(
  'shell:openExternal',
  (async ( url: string) => {
    const raw = typeof url === 'string' ? url.trim() : ''
    if (!raw) {
      throw new AppError('VALIDATION', 'errors.urlRequired')
    }
    let parsed: URL
    try {
      parsed = parseOpenExternalUrl(raw)
    } catch {
      try {
        parsed = new URL(raw)
      } catch {
        throw new AppError('VALIDATION', 'errors.invalidUrl', String(raw))
      }
      throw new AppError(
        'VALIDATION',
        'errors.unsupportedUrlProtocol',
        String(parsed.protocol)
      )
    }
    const href = parsed.href
    try {
      await host.shell.openExternal(href)
      return { ok: true as const, url: href }
    } catch (first) {
      try {
        await openExternalUrlSafe(href)
        return { ok: true as const, url: href, via: 'fallback' as const }
      } catch {
        throw new AppError(
          'IO',
          'errors.openUrlFailed',
          first instanceof Error ? first.message : String(first)
        )
      }
    }
  })
)

reg(
  'shell:openPath',
  (async ( filePath: string) => {
    const p = jailHttpPath(host, filePath)
    const err = await host.shell.openPath(p)
    if (err) throw new AppError('IO', err)
    return { ok: true as const }
  })
)

reg(
  'shell:showItemInFolder',
  (async ( filePath: string) => {
    const p = jailHttpPath(host, filePath)
    host.shell.showItemInFolder(p)
    return { ok: true as const }
  })
)

}
